import React, { useState } from 'react';
import { X, FileText, Trash2 } from 'lucide-react';
import Swal from "sweetalert2"; // ✅ Import SweetAlert2
import '../pages/Water.css';

const WaterDocUploadModal = ({
  show,
  onClose,
  linkDocs = [],
  setLinkDocs,
  landDocs = [],
  setLandDocs,
  othDocs = [],
  setOthDocs,
  linkLabel = "Plan Doc",
  showLandDocs = true,
  showOthDocs = true,
  existingFilesSize = 0, // Passed from DB
  maxFileSize = 1,       // ✅ Changed default to 1 MB
  title = "Upload Documents"
}) => {
  
  if (!show) return null;

  // Constants
  const MAX_FILE_SIZE_BYTES = maxFileSize * 1024 * 1024; 

  // --- 1. Helper to calculate total size of ALL files currently in the modal ---
  const getCurrentTotalBytes = () => {
    let size = parseFloat(existingFilesSize) || 0;
    
    // Add sizes of currently selected files
    if (linkDocs) linkDocs.forEach(f => size += (f.size || 0));
    if (showLandDocs && landDocs) landDocs.forEach(f => size += (f.size || 0));
    if (showOthDocs && othDocs) othDocs.forEach(f => size += (f.size || 0));
    
    return size;
  };

  const totalCombinedSize = getCurrentTotalBytes();
  const currentTotalMB = (totalCombinedSize / (1024 * 1024)).toFixed(2);
  const isOverLimit = totalCombinedSize > MAX_FILE_SIZE_BYTES;

  // --- 2. Logic with SweetAlert (Matching Pollution Form) ---
  const handleFilesAppend = (e, setter) => {
    if (e.target.files && e.target.files.length > 0) {
      const incomingFiles = Array.from(e.target.files);
      const incomingSize = incomingFiles.reduce((sum, f) => sum + f.size, 0);

      // Check: Stored on Server + Already picked New + Just now picked New
      if (totalCombinedSize + incomingSize > MAX_FILE_SIZE_BYTES) {
        
        // Calculate remaining space in MB
        const remainingBytes = Math.max(0, MAX_FILE_SIZE_BYTES - totalCombinedSize);
        const remainingMB = (remainingBytes / 1024 / 1024).toFixed(2);

        // ✅ Using SweetAlert2
        Swal.fire({
          icon: "error",
          title: "Limit Exceeded",
          text: `Total size cannot exceed ${maxFileSize}MB. You only have ${remainingMB} MB left.`,
        });
        
        e.target.value = ""; // Clear input
        return;
      }

      setter((prevFiles) => [...prevFiles, ...incomingFiles]);
      e.target.value = "";
    }
  };

  const removeFile = (setter, index) => {
    setter(prev => prev.filter((_, i) => i !== index));
  };

  // --- Helper Component for File List ---
  const FileList = ({ files, onRemove }) => {
    if (!files || files.length === 0) return null;
    return (
      <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
        {files.map((file, index) => (
          <div key={index} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            background: '#f8f9fa', padding: '8px', borderRadius: '4px', border: '1px solid #dee2e6'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
              <FileText size={16} color="#6c757d" />
              <span style={{ fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
                {file.name}
              </span>
              <span style={{ fontSize: '11px', color: '#999' }}>
                ({(file.size / (1024 * 1024)).toFixed(2)} MB)
              </span>
            </div>
            <button 
              onClick={() => onRemove(index)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
            >
              <Trash2 size={16} color="#dc3545" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="custom-modal-overlay">
      <div className="custom-modal" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="m-0">{title}</h5>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>

        {/* --- Progress Bar --- */}
        <div className="mb-4" style={{ background: '#f1f3f5', padding: '10px', borderRadius: '6px' }}>
          <div className="d-flex justify-content-between mb-1" style={{ fontSize: '12px', fontWeight: '500' }}>
            <span>Total Size Used:</span>
            <span style={{ color: isOverLimit ? '#dc3545' : '#495057' }}>
              {currentTotalMB} MB / {maxFileSize} MB
            </span>
          </div>
          <div style={{ height: '8px', background: '#e9ecef', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${Math.min((totalCombinedSize / MAX_FILE_SIZE_BYTES) * 100, 100)}%`,
              background: isOverLimit ? '#dc3545' : '#28a745',
              transition: 'width 0.3s ease'
            }}></div>
          </div>
        </div>

        {/* LINK DOC SECTION */}
        <div className="mb-4">
          <label className="form-label fw-semibold">{linkLabel}:</label>
          <input
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={(e) => handleFilesAppend(e, setLinkDocs)}
            className="form-control"
          />
          <FileList files={linkDocs} onRemove={(i) => removeFile(setLinkDocs, i)} />
        </div>

        {/* TITLE DOC SECTION */}
        {showLandDocs && (
          <div className="mb-4">
            <label className="form-label fw-semibold">Title Doc:</label>
            <input
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onChange={(e) => handleFilesAppend(e, setLandDocs)}
              className="form-control"
            />
            <FileList files={landDocs} onRemove={(i) => removeFile(setLandDocs, i)} />
          </div>
        )}

        {/* OTHER DOC SECTION */}
        {showOthDocs && (
          <div className="mb-4">
            <label className="form-label fw-semibold">Other Doc:</label>
            <input
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onChange={(e) => handleFilesAppend(e, setOthDocs)}
              className="form-control"
            />
            <FileList files={othDocs} onRemove={(i) => removeFile(setOthDocs, i)} />
          </div>
        )}

        <div className="d-flex justify-content-end gap-2 mt-3">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button 
            className="btn btn-primary" 
            onClick={onClose}
            disabled={isOverLimit}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default WaterDocUploadModal;