const { test } = require('node:test');
const assert = require('node:assert/strict');

const pool = require('../src/config/db');

const {
  createTransaction,
} = require('../src/controllers/transactionController');

async function runScenario(options = {}) {
  const originalConnect = pool.connect;

  const calls = [];
  const releases = [];
  const errors = [];
  const responses = [];

  const originalError = new Error('Simulated database failure');
  const rollbackError = new Error('Simulated rollback failure');

  const client = {
    async query(sql, params) {
      const query = String(sql).trim();

      calls.push({
        sql: query,
        params,
      });

      if (
        query === 'ROLLBACK' &&
        options.failRollback
      ) {
        throw rollbackError;
      }

      if (
        options.failAt &&
        query.startsWith(options.failAt)
      ) {
        throw originalError;
      }

      if (query.startsWith('SELECT')) {
        return {
          rows: [
            {
              sku: 'MOCHI_MIX_6',
              name: 'Mochi Mix Varian',
              variant: 'Isi 6',
              price: 40000,
              stock: 10,
            },
          ],
        };
      }

      if (
        query.startsWith('INSERT INTO transactions')
      ) {
        return {
          rows: [
            {
              id: 1,
              total: 40000,
              payment_method: 'cash',
              payment_status: 'paid',
              channel: 'offline',
              created_at: '2026-12-19T00:00:00Z',
            },
          ],
        };
      }

      return {
        rows: [],
        rowCount: 1,
      };
    },

    release(error) {
      releases.push(error);
    },
  };

  pool.connect = async () => {
    if (options.failConnect) {
      throw originalError;
    }

    return client;
  };

  const req = {
    body: {
      items: [
        {
          sku: 'MOCHI_MIX_6',
          qty: 1,
        },
      ],
      payment: {
        method: 'cash',
      },
      channel: 'offline',
    },
  };

  const res = {
    statusCode: 200,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(body) {
      responses.push({
        status: this.statusCode,
        body,
      });

      return this;
    },
  };

  try {
    await createTransaction(
      req,
      res,
      error => errors.push(error)
    );

    return {
      calls,
      releases,
      errors,
      responses,
      originalError,
      rollbackError,
    };
  } finally {
    pool.connect = originalConnect;
  }
}

const countQuery = (result, sql) =>
  result.calls.filter(
    call => call.sql === sql
  ).length;

test('CTRL-11: handles connection failure', async () => {
  const result = await runScenario({
    failConnect: true,
  });

  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0], result.originalError);
  assert.equal(result.calls.length, 0);
  assert.equal(result.releases.length, 0);
  assert.equal(result.responses.length, 0);
});

test('CTRL-12: safely handles BEGIN failure', async () => {
  const result = await runScenario({
    failAt: 'BEGIN',
  });

  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0], result.originalError);
  assert.equal(countQuery(result, 'ROLLBACK'), 0);
  assert.equal(result.releases.length, 1);
  assert.equal(result.releases[0], result.originalError);
});

test('CTRL-13: preserves original error when rollback fails', async () => {
  const result = await runScenario({
    failAt: 'INSERT INTO transaction_items',
    failRollback: true,
  });

  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0], result.originalError);
  assert.equal(countQuery(result, 'ROLLBACK'), 1);
  assert.equal(result.releases.length, 1);
  assert.equal(result.releases[0], result.rollbackError);
  assert.equal(result.responses.length, 0);
});

test('CTRL-14: rolls back failed transaction insert', async () => {
  const result = await runScenario({
    failAt: 'INSERT INTO transactions',
  });

  assert.equal(result.errors[0], result.originalError);
  assert.equal(countQuery(result, 'ROLLBACK'), 1);
  assert.equal(countQuery(result, 'COMMIT'), 0);
  assert.equal(result.releases.length, 1);
  assert.equal(result.responses.length, 0);
});

test('CTRL-15: rolls back failed transaction item insert', async () => {
  const result = await runScenario({
    failAt: 'INSERT INTO transaction_items',
  });

  assert.equal(result.errors[0], result.originalError);
  assert.equal(countQuery(result, 'ROLLBACK'), 1);
  assert.equal(countQuery(result, 'COMMIT'), 0);
  assert.equal(result.releases.length, 1);
  assert.equal(result.responses.length, 0);
});

test('CTRL-16: rolls back failed stock update', async () => {
  const result = await runScenario({
    failAt: 'UPDATE products',
  });

  assert.equal(result.errors[0], result.originalError);
  assert.equal(countQuery(result, 'ROLLBACK'), 1);
  assert.equal(countQuery(result, 'COMMIT'), 0);
  assert.equal(result.releases.length, 1);
  assert.equal(result.responses.length, 0);
});

test('CTRL-17: handles COMMIT failure without retry', async () => {
  const result = await runScenario({
    failAt: 'COMMIT',
  });

  assert.equal(result.errors[0], result.originalError);
  assert.equal(countQuery(result, 'COMMIT'), 1);
  assert.equal(countQuery(result, 'ROLLBACK'), 1);
  assert.equal(result.releases.length, 1);
  assert.equal(result.responses.length, 0);
});

test('CTRL-18: successful transaction releases connection once', async () => {
  const result = await runScenario();

  assert.equal(result.errors.length, 0);
  assert.equal(countQuery(result, 'COMMIT'), 1);
  assert.equal(countQuery(result, 'ROLLBACK'), 0);
  assert.equal(result.releases.length, 1);
  assert.equal(result.releases[0], undefined);

  assert.equal(result.responses.length, 1);
  assert.equal(result.responses[0].status, 200);
  assert.equal(
    result.responses[0].body.data.total,
    40000
  );

  const insertItem = result.calls.find(
    call => call.sql.startsWith(
      'INSERT INTO transaction_items'
    )
  );

  assert.equal(insertItem.params.length, 7);
  assert.equal(insertItem.params[6], 40000);
});
