import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import QRCode from 'qrcode';
import { Camera, CameraOff, Upload, Search, CreditCard } from 'lucide-react';
import { apiRequest } from '../api/client';

const SAMPLE_CODES = [
  { label: 'Aarav (PRN2026001)', code: 'LIB-ID-1001' },
  { label: 'Priya (PRN2026002)', code: 'LIB-ID-1002' },
  { label: 'Rohan (PRN2026003)', code: 'LIB-ID-1003' }
];

export default function IdCardScanner({ onStudentFound }) {
  const [scanInput, setScanInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [scannedStudent, setScannedStudent] = useState(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState('');
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  async function lookupCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed) return;

    setErrorMsg('');
    setStatusMsg('Looking up student ID card...');

    try {
      const data = await apiRequest(`/students/scan/${encodeURIComponent(trimmed)}`);
      setScannedStudent(data.student);
      onStudentFound(data.student);
      setStatusMsg(`ID Card verified: ${data.student.name} (${data.student.prn})`);

      const qrUrl = await QRCode.toDataURL(data.student.id_card_code, { width: 96, margin: 1 });
      setQrPreviewUrl(qrUrl);
    } catch (err) {
      setScannedStudent(null);
      setQrPreviewUrl('');
      setStatusMsg('');
      setErrorMsg(err.message);
    }
  }

  async function toggleCamera() {
    if (cameraActive) {
      try {
        await scannerRef.current?.stop();
      } catch {
        // ignore stop errors
      }
      setCameraActive(false);
      return;
    }

    setErrorMsg('');
    try {
      const html5Qr = new Html5Qrcode('id-card-qr-reader');
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 160 } },
        async (decodedText) => {
          setScanInput(decodedText);
          await lookupCode(decodedText);
          try {
            await html5Qr.stop();
          } catch {
            // ignore
          }
          setCameraActive(false);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err) {
      setCameraActive(false);
      setErrorMsg(
        `Camera unavailable (${err?.message || 'permission denied'}). Use USB barcode input, image upload, or sample ID cards below.`
      );
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const html5Qr = new Html5Qrcode('id-card-qr-reader-file');
      const decodedText = await html5Qr.scanFile(file, true);
      setScanInput(decodedText);
      await lookupCode(decodedText);
    } catch {
      setErrorMsg('Could not detect a QR/Barcode in the uploaded image.');
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="card">
      <h2 className="card-title">
        <CreditCard size={19} color="#2563eb" />
        Student ID Card Scanner
      </h2>
      <p className="card-subtitle">
        Scan a student ID QR/barcode via camera, upload an ID image, or use a USB barcode scanner / PRN.
      </p>

      <div className="scanner-box">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <button
            type="button"
            className={`btn ${cameraActive ? 'btn-danger' : 'btn-primary'} btn-sm`}
            onClick={toggleCamera}
          >
            {cameraActive ? <CameraOff size={15} /> : <Camera size={15} />}
            {cameraActive ? 'Stop Camera' : 'Scan with Camera'}
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            Upload ID QR Image
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleImageUpload}
          />
        </div>

        <div
          id="id-card-qr-reader"
          style={{ width: '100%', display: cameraActive ? 'block' : 'none', marginBottom: 10 }}
        />
        <div id="id-card-qr-reader-file" style={{ display: 'none' }} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupCode(scanInput);
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input
            className="input"
            type="text"
            placeholder="Scan barcode or enter PRN / ID Code (e.g. LIB-ID-1001)"
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary">
            <Search size={16} />
            Lookup
          </button>
        </form>

        <div className="sample-cards">
          <span style={{ fontSize: 12, color: '#64748b', alignSelf: 'center' }}>Quick test IDs:</span>
          {SAMPLE_CODES.map((item) => (
            <button
              key={item.code}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setScanInput(item.code);
                lookupCode(item.code);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && <div className="alert alert-success">{statusMsg}</div>}
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

      {scannedStudent && (
        <div className="id-card-preview">
          <div style={{ fontSize: 13 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#1e3a8a' }}>{scannedStudent.name}</div>
            <div>
              <strong>PRN:</strong> {scannedStudent.prn} &nbsp;|&nbsp; <strong>ID:</strong>{' '}
              {scannedStudent.id_card_code}
            </div>
            <div>
              <strong>Class:</strong> {scannedStudent.class_name} ({scannedStudent.section}) &nbsp;|&nbsp;{' '}
              <strong>Roll:</strong> {scannedStudent.roll_no} &nbsp;|&nbsp; <strong>Age:</strong>{' '}
              {scannedStudent.age}
            </div>
            <div style={{ color: '#475569' }}>{scannedStudent.email}</div>
          </div>
          {qrPreviewUrl && (
            <img
              src={qrPreviewUrl}
              alt="Student ID QR"
              style={{ width: 84, height: 84, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff' }}
            />
          )}
        </div>
      )}
    </div>
  );
}
