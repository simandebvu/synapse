import { describe, it, expect } from 'vitest'
import {
  validateFile,
  validateFileAsync,
  validateFileContent,
  detectFileType,
  getFileExtension,
  formatFileSize,
  getAcceptedFileTypes,
  getSupportedFormatsDisplay,
  MAX_FILE_SIZE,
} from './fileValidation'

describe('fileValidation', () => {
  describe('getFileExtension', () => {
    it('should extract file extension correctly', () => {
      expect(getFileExtension('document.txt')).toBe('.txt')
      expect(getFileExtension('report.pdf')).toBe('.pdf')
      expect(getFileExtension('letter.docx')).toBe('.docx')
    })

    it('should handle files with multiple dots', () => {
      expect(getFileExtension('my.file.name.txt')).toBe('.txt')
      expect(getFileExtension('archive.tar.gz')).toBe('.gz')
    })

    it('should handle files without extension', () => {
      expect(getFileExtension('README')).toBe('')
      expect(getFileExtension('noextension')).toBe('')
    })

    it('should handle uppercase extensions', () => {
      expect(getFileExtension('document.TXT')).toBe('.txt')
      expect(getFileExtension('report.PDF')).toBe('.pdf')
    })
  })

  describe('formatFileSize', () => {
    it('should format bytes correctly', () => {
      expect(formatFileSize(0)).toBe('0 Bytes')
      expect(formatFileSize(500)).toBe('500.00 Bytes')
      expect(formatFileSize(1024)).toBe('1.00 KB')
    })

    it('should format kilobytes correctly', () => {
      expect(formatFileSize(1024 * 5)).toBe('5.00 KB')
      expect(formatFileSize(1024 * 500)).toBe('500.00 KB')
    })

    it('should format megabytes correctly', () => {
      expect(formatFileSize(1024 * 1024)).toBe('1.00 MB')
      expect(formatFileSize(1024 * 1024 * 5)).toBe('5.00 MB')
    })

    it('should format gigabytes correctly', () => {
      expect(formatFileSize(1024 * 1024 * 1024)).toBe('1.00 GB')
      expect(formatFileSize(1024 * 1024 * 1024 * 2.5)).toBe('2.50 GB')
    })
  })

  describe('detectFileType', () => {
    it('should detect TXT files by extension', () => {
      const file = new File(['content'], 'document.txt', { type: 'text/plain' })
      expect(detectFileType(file)).toBe('txt')
    })

    it('should detect PDF files by extension', () => {
      const file = new File(['content'], 'document.pdf', { type: 'application/pdf' })
      expect(detectFileType(file)).toBe('pdf')
    })

    it('should detect DOCX files by extension', () => {
      const file = new File(['content'], 'document.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      expect(detectFileType(file)).toBe('docx')
    })

    it('should detect file type by MIME type when extension is wrong', () => {
      const file = new File(['content'], 'document.unknown', { type: 'text/plain' })
      expect(detectFileType(file)).toBe('txt')
    })

    it('should return null for unsupported file types', () => {
      const file = new File(['content'], 'image.jpg', { type: 'image/jpeg' })
      expect(detectFileType(file)).toBeNull()
    })

    it('should handle files with uppercase extensions', () => {
      const file = new File(['content'], 'DOCUMENT.TXT', { type: 'text/plain' })
      expect(detectFileType(file)).toBe('txt')
    })
  })

  describe('validateFile - synchronous validation', () => {
    it('should validate a valid TXT file', () => {
      const file = new File(['Sample content'], 'document.txt', { type: 'text/plain' })
      const result = validateFile(file)

      expect(result.isValid).toBe(true)
      expect(result.fileType).toBe('txt')
      expect(result.fileName).toBe('document.txt')
      expect(result.error).toBeUndefined()
    })

    it('should validate a valid PDF file', () => {
      const file = new File(['%PDF-1.4 content'], 'document.pdf', { type: 'application/pdf' })
      const result = validateFile(file)

      expect(result.isValid).toBe(true)
      expect(result.fileType).toBe('pdf')
    })

    it('should validate a valid DOCX file', () => {
      const file = new File(['PK content'], 'document.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      const result = validateFile(file)

      expect(result.isValid).toBe(true)
      expect(result.fileType).toBe('docx')
    })

    it('should reject empty files', () => {
      const file = new File([], 'empty.txt', { type: 'text/plain' })
      const result = validateFile(file)

      expect(result.isValid).toBe(false)
      expect(result.error).toBe('File is empty')
    })

    it('should reject files exceeding max size', () => {
      // Use a reasonable test size instead of actual MAX_FILE_SIZE to avoid timeouts
      // The validation logic only checks file.size, so we can mock a large file
      const testSize = MAX_FILE_SIZE + 1
      const file = new File(['x'], 'large.txt', { type: 'text/plain' })
      // Mock the size property
      Object.defineProperty(file, 'size', { value: testSize, writable: false })
      const result = validateFile(file)

      expect(result.isValid).toBe(false)
      expect(result.error).toContain('File size exceeds maximum')
    })

    it('should reject unsupported file types', () => {
      const file = new File(['content'], 'image.jpg', { type: 'image/jpeg' })
      const result = validateFile(file)

      expect(result.isValid).toBe(false)
      expect(result.error).toContain('Unsupported file type')
    })

    it('should include file metadata in result', () => {
      const file = new File(['content'], 'test.txt', { type: 'text/plain' })
      const result = validateFile(file)

      expect(result.fileName).toBe('test.txt')
      expect(result.fileSize).toBe(7) // 'content'.length
    })
  })

  describe('validateFileContent - magic number validation', () => {
    it('should validate TXT file content without null bytes', async () => {
      const file = new File(['This is plain text content'], 'document.txt', {
        type: 'text/plain',
      })
      const isValid = await validateFileContent(file, 'txt')

      expect(isValid).toBe(true)
    })

    it('should reject TXT files with null bytes (binary content)', async () => {
      const binaryContent = new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x00, 0x57])
      const file = new File([binaryContent], 'binary.txt', { type: 'text/plain' })
      const isValid = await validateFileContent(file, 'txt')

      expect(isValid).toBe(false)
    })

    it('should validate PDF magic number', async () => {
      const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
      const file = new File([pdfHeader, 'rest of content'], 'document.pdf', {
        type: 'application/pdf',
      })
      const isValid = await validateFileContent(file, 'pdf')

      expect(isValid).toBe(true)
    })

    it('should reject invalid PDF magic number', async () => {
      const file = new File(['Not a PDF'], 'fake.pdf', { type: 'application/pdf' })
      const isValid = await validateFileContent(file, 'pdf')

      expect(isValid).toBe(false)
    })

    it('should validate DOCX magic number (ZIP signature)', async () => {
      const docxHeader = new Uint8Array([0x50, 0x4b, 0x03, 0x04])
      const file = new File([docxHeader, 'zip content'], 'document.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      const isValid = await validateFileContent(file, 'docx')

      expect(isValid).toBe(true)
    })

    it('should reject invalid DOCX magic number', async () => {
      const file = new File(['Not a DOCX'], 'fake.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      const isValid = await validateFileContent(file, 'docx')

      expect(isValid).toBe(false)
    })
  })

  describe('validateFileAsync - full validation', () => {
    it('should validate a proper TXT file completely', async () => {
      const file = new File(['Valid text content'], 'document.txt', { type: 'text/plain' })
      const result = await validateFileAsync(file)

      expect(result.isValid).toBe(true)
      expect(result.fileType).toBe('txt')
      expect(result.error).toBeUndefined()
    })

    it('should validate a proper PDF file completely', async () => {
      const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46])
      const file = new File([pdfHeader, 'PDF content'], 'document.pdf', {
        type: 'application/pdf',
      })
      const result = await validateFileAsync(file)

      expect(result.isValid).toBe(true)
      expect(result.fileType).toBe('pdf')
    })

    it('should reject files that fail basic validation', async () => {
      const file = new File([], 'empty.txt', { type: 'text/plain' })
      const result = await validateFileAsync(file)

      expect(result.isValid).toBe(false)
      expect(result.error).toBe('File is empty')
    })

    it('should reject files with mismatched content', async () => {
      const file = new File(['Not a PDF'], 'fake.pdf', { type: 'application/pdf' })
      const result = await validateFileAsync(file)

      expect(result.isValid).toBe(false)
      expect(result.error).toContain('File content does not match')
    })
  })

  describe('getAcceptedFileTypes', () => {
    it('should return accepted file types string', () => {
      const accepted = getAcceptedFileTypes()

      expect(accepted).toContain('.txt')
      expect(accepted).toContain('.pdf')
      expect(accepted).toContain('.docx')
      expect(accepted).toContain('text/plain')
      expect(accepted).toContain('application/pdf')
    })

    it('should be comma-separated', () => {
      const accepted = getAcceptedFileTypes()
      expect(accepted).toMatch(/^[^,]+(,[^,]+)*$/)
    })
  })

  describe('getSupportedFormatsDisplay', () => {
    it('should return human-readable format list', () => {
      const display = getSupportedFormatsDisplay()

      expect(display).toContain('Text File')
      expect(display).toContain('PDF Document')
      expect(display).toContain('Word Document')
      expect(display).toContain('.TXT')
      expect(display).toContain('.PDF')
      expect(display).toContain('.DOCX')
    })

    it('should be comma-separated', () => {
      const display = getSupportedFormatsDisplay()
      expect(display.includes(',')).toBe(true)
    })
  })

  describe('edge cases', () => {
    it('should handle file at exact max size', () => {
      // Mock the file size to avoid creating a 10MB string
      const file = new File(['x'], 'max-size.txt', { type: 'text/plain' })
      Object.defineProperty(file, 'size', { value: MAX_FILE_SIZE, writable: false })
      const result = validateFile(file)

      expect(result.isValid).toBe(true)
    })

    it('should handle file with no name', () => {
      const file = new File(['content'], '', { type: 'text/plain' })
      const result = validateFile(file)

      expect(result.fileName).toBe('')
    })

    it('should handle special characters in filename', () => {
      const file = new File(['content'], 'my-file (1) [test].txt', { type: 'text/plain' })
      const result = validateFile(file)

      expect(result.isValid).toBe(true)
      expect(result.fileName).toBe('my-file (1) [test].txt')
    })
  })
})
