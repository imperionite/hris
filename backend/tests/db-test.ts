import pool from '../src/config/database.js';

async function testDatabaseConnection() {
  try {
    const connection = await pool.getConnection();

    console.log('Connected to database!');

    const [rows] = await connection.query(
      'SELECT VERSION() AS version, DATABASE() AS databaseName',
    );

    // const [rows] = await pool.query('SELECT 1');

    console.log('Database information:', rows);

    connection.release();
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testDatabaseConnection();
