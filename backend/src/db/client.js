const fs = require('fs');
const path = require('path');
const cassandra = require('cassandra-driver');

const hosts = process.env.SCYLLA_HOSTS ? process.env.SCYLLA_HOSTS.split(',') : ['127.0.0.1'];
const keyspace = process.env.SCYLLA_KEYSPACE || 'xclone';

// First, client without keyspace (to create it if missing)
const migrationClient = new cassandra.Client({
  contactPoints: hosts,
  localDataCenter: 'datacenter1'
});

// Real client for app
const client = new cassandra.Client({
  contactPoints: hosts,
  localDataCenter: 'datacenter1',
  keyspace: keyspace
});

async function runMigrations() {
  console.log(`Connecting to ScyllaDB on ${hosts.join(',')}`);
  await migrationClient.connect();

  let cqlFile = path.resolve(__dirname, '../../schema.cql');
  if (!fs.existsSync(cqlFile)) {
     // In Docker, if we copy or mount it to /app
     cqlFile = path.join(process.cwd(), 'schema.cql');
  }
  const cql = fs.readFileSync(cqlFile, 'utf8');

  // Split by ';' but avoid splitting within query strings
  const queries = cql.split(';')
    .map(q => q.replace(/--.*$/gm, '').trim()) // remove comments
    .filter(q => q.length > 0);

  // 1. Create keyspace
  const createKsQuery = queries.find(q => q.toUpperCase().includes('CREATE KEYSPACE'));
  if (createKsQuery) {
     console.log('Executing Keyspace creation...');
     await migrationClient.execute(createKsQuery);
  }
  
  await migrationClient.shutdown();
  // Wait a sec for propagation
  await new Promise(r => setTimeout(r, 1000));
  
  // 2. Execute table creation using the main client which has keyspace bound
  console.log('Connecting main DB client...');
  await client.connect();
  
  for (let query of queries) {
    if (query.toUpperCase().includes('CREATE KEYSPACE')) continue;
    if (query.toUpperCase().startsWith('USE')) continue;
    
    try {
      console.log(`Executing table migration...`);
      await client.execute(query);
    } catch (err) {
      console.error(`Error executing query: ${query}\n`, err);
      throw err;
    }
  }

  console.log('Migration completed successfully.');
}

module.exports = { client, runMigrations };
