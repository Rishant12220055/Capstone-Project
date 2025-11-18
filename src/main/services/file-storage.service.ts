import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export class FileStorageService {
  private vaultPath: string;
  private resumesPath: string;
  private interviewsPath: string;
  private encryptionKey: Buffer;

  constructor(vaultPath: string) {
    this.vaultPath = vaultPath;
    this.resumesPath = path.join(vaultPath, 'resumes');
    this.interviewsPath = path.join(vaultPath, 'interviews');
    
    // Initialize encryption key (in production, this should be securely managed)
    this.encryptionKey = crypto.scryptSync('quick-screening-key', 'salt', 32);
    
    this.initializeVault();
  }

  private initializeVault(): void {
    // Create vault directories
    [this.vaultPath, this.resumesPath, this.interviewsPath].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async storeResume(sourcePath: string, candidateId: string): Promise<string> {
    const ext = path.extname(sourcePath);
    const fileName = `${candidateId}${ext}`;
    const destPath = path.join(this.resumesPath, fileName);

    // Read and encrypt file
    const fileData = fs.readFileSync(sourcePath);
    const encrypted = this.encryptFile(fileData);
    
    fs.writeFileSync(destPath, encrypted);
    
    return destPath;
  }

  async storeInterviewRecording(sourcePath: string, interviewId: string): Promise<string> {
    const ext = path.extname(sourcePath);
    const fileName = `${interviewId}${ext}`;
    const destPath = path.join(this.interviewsPath, fileName);

    // Read and encrypt file
    const fileData = fs.readFileSync(sourcePath);
    const encrypted = this.encryptFile(fileData);
    
    fs.writeFileSync(destPath, encrypted);
    
    return destPath;
  }

  async retrieveFile(filePath: string): Promise<Buffer> {
    const encrypted = fs.readFileSync(filePath);
    return this.decryptFile(encrypted);
  }

  async deleteFile(filePath: string): Promise<void> {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  private encryptFile(data: Buffer): Buffer {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', this.encryptionKey, iv);
    
    const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
    
    // Prepend IV to encrypted data
    return Buffer.concat([iv, encrypted]);
  }

  private decryptFile(data: Buffer): Buffer {
    const iv = data.slice(0, 16);
    const encryptedData = data.slice(16);
    
    const decipher = crypto.createDecipheriv('aes-256-cbc', this.encryptionKey, iv);
    
    return Buffer.concat([decipher.update(encryptedData), decipher.final()]);
  }

  // Clean up old files based on retention policy
  async cleanupOldFiles(daysToRetain: number = 90): Promise<number> {
    let deletedCount = 0;
    const cutoffDate = Date.now() - (daysToRetain * 24 * 60 * 60 * 1000);

    const cleanDirectory = (dirPath: string) => {
      if (!fs.existsSync(dirPath)) return;

      const files = fs.readdirSync(dirPath);
      files.forEach(file => {
        const filePath = path.join(dirPath, file);
        const stats = fs.statSync(filePath);
        
        if (stats.mtimeMs < cutoffDate) {
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      });
    };

    cleanDirectory(this.resumesPath);
    cleanDirectory(this.interviewsPath);

    return deletedCount;
  }
}
