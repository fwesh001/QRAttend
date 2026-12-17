const fs = require('fs');
const mysql = require('mysql2/promise');

const REQUIRED_ENV = [
  'AIVEN_HOST',
  'AIVEN_PORT',
  'AIVEN_USER',
  'AIVEN_PASSWORD',
  'AIVEN_DATABASE',
];

async function importDb() {
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    console.error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        'Copy .env.example to .env (or export them) and fill in your Aiven MySQL credentials.'
    );
    process.exit(1);
  }

  const sqlPath = process.argv[2] || 'sql/schema.sql';

  console.log('Connecting to Aiven MySQL...');
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.AIVEN_HOST,
      port: Number(process.env.AIVEN_PORT),
      user: process.env.AIVEN_USER,
      password: process.env.AIVEN_PASSWORD,
      database: process.env.AIVEN_DATABASE,
      ssl: {
        rejectUnauthorized: false,
      },
      multipleStatements: true,
    });

    console.log(`Reading ${sqlPath}...`);
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('Importing schema...');
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    await connection.query(sql);
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');

    console.log('Import complete.');
  } catch (error) {
    console.error('Import failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (connection) await connection.end();
  }
}

importDb();
