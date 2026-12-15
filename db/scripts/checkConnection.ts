import { connectMongoDB, disconnectMongoDB, getMongoStats } from '../connection/mongodb';

async function main() {
  try {
    await connectMongoDB();
    const stats = await getMongoStats();
    console.log('\n=== FinSync MongoDB Connection Check ===');
    console.log(`Status      : Connected`);
    console.log(`Host        : ${stats.host}`);
    console.log(`Database    : ${stats.database}`);
    console.log(`Edition     : MongoDB ${stats.mongoVersion}`);
    console.log(`Collections : ${stats.collectionsCount}`);
    for (const col of stats.collections) {
      console.log(`  - ${col.name}: ${col.count} docs`);
    }
    console.log('========================================\n');
  } catch (error) {
    console.error('MongoDB connection check failed:', error);
    process.exitCode = 1;
  } finally {
    await disconnectMongoDB();
  }
}

main();
