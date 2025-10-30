const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

async function fixGzipFile(filePath) {
  try {
    // Read the corrupted gzip file
    const rawData = fs.readFileSync(filePath);
    
    // Try to read it as text first (in case it's not actually gzipped)
    const tempPath = path.join(path.dirname(filePath), `${path.basename(filePath)}.tmp`);
    
    // Write to a temp file
    fs.writeFileSync(tempPath, rawData);
    
    // Now gzip it properly
    const output = fs.createWriteStream(filePath);
    const gzip = zlib.createGzip();
    const input = fs.createReadStream(tempPath);
    
    await new Promise((resolve, reject) => {
      input.pipe(gzip).pipe(output)
        .on('finish', resolve)
        .on('error', reject);
    });
    
    // Clean up temp file
    fs.unlinkSync(tempPath);
    
    console.log(`Successfully fixed ${filePath}`);
  } catch (err) {
    console.error(`Error fixing ${filePath}: ${err.message}`);
  }
}

async function main() {
  const files = [
    path.join(__dirname, 'Callbacks', '2025-08-06.gz'),
    path.join(__dirname, 'Incoming', '2025-08-06.gz')
  ];
  
  for (const file of files) {
    await fixGzipFile(file);
  }
}

main().catch(console.error);
