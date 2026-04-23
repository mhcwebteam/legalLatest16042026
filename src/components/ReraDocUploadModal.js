import React, { useState } from 'react';
import '../pages/Water.css'; 
import { FileList } from './FileList'; 
import Swal from 'sweetalert2'; 

const ReraDocUploadModal = ({
  show,
  onClose,
  files = [],
  setFiles,
  title = "Upload Documents",
  existingFilesSize = 0 // ✅ Passed from Parent: (DB Size + Files in the OTHER modal)
}) => {
  
  if (!show) return null;

  // ✅ CONSTANT: HARD LIMIT 1 MB TOTAL
  const MAX_TOTAL_SIZE = 1 * 1024 * 1024; // 1 MB

  // Helper to format bytes to KB/MB for display
  const formatSize = (bytes) => {
    if (bytes === 0) return '0 KB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 1. Calculate Space Currently Used
  // (Base Size from Parent + Files currently selected in THIS modal)
  const currentModalFilesSize = files.reduce((acc, file) => acc + file.size, 0);
  const totalUsedNow = existingFilesSize + currentModalFilesSize;
  const remainingSpace = Math.max(0, MAX_TOTAL_SIZE - totalUsedNow);

  // Calculate percentage for progress bar
  const usagePercentage = Math.min(100, (totalUsedNow / MAX_TOTAL_SIZE) * 100);

  const handleFilesAppend = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const incomingFiles = Array.from(e.target.files);
      const validFiles = [];
      const errors = [];
      
      // Temporary tracker to see if adding the next file in the loop fits
      let tempTotalUsed = totalUsedNow;

      incomingFiles.forEach(file => {
        // A. Validate Type
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
          errors.push(`<strong>${file.name}</strong>: Only PDF files are allowed.`);
          return;
        }

        // B. Validate Total Size
        // Check if adding this specific file exceeds the 1MB Grand Total
        if (tempTotalUsed + file.size > MAX_TOTAL_SIZE) {
          errors.push(`<strong>${file.name}</strong> (${formatSize(file.size)}): Cannot upload. Total limit of 1 MB would be exceeded.`);
          return; 
        }

        // If valid, add to list and increment our temporary tracker
        validFiles.push(file);
        tempTotalUsed += file.size;
      });
      
      // Show Errors
      if (errors.length > 0) {
        Swal.fire({
          icon: 'error',
          title: 'Upload Limit Exceeded',
          html: errors.join('<br>'),
          confirmButtonText: 'OK',
          confirmButtonColor: '#d33'
        });
      }
      
      // Update State
      if (validFiles.length > 0) {
        setFiles(prevFiles => [...prevFiles, ...validFiles]);
      }
      
      // Reset input
      e.target.value = '';
    }
  };

  const removeFile = (index) => {
    setFiles(prevFiles => prevFiles.filter((_, i) => i !== index));
  };

  return (
    <div className="custom-modal-overlay">
      <div className="custom-modal">
        <h5 className="mb-3 border-bottom pb-2">{title}</h5>

        {/* ✅ TOTAL SIZE INDICATOR */}
        <div className="mb-3 p-3 bg-light rounded border">
           <div className="d-flex justify-content-between fw-bold" style={{fontSize: '12px', color: '#555'}}>
              <span>Used: {formatSize(totalUsedNow)}</span>
              <span>Total Limit: 1 MB</span>
           </div>
           
           {/* Progress Bar */}
           <div className="progress mt-1" style={{height: '10px'}}>
              <div 
                className={`progress-bar ${usagePercentage > 90 ? 'bg-danger' : usagePercentage > 70 ? 'bg-warning' : 'bg-success'}`} 
                role="progressbar" 
                style={{width: `${usagePercentage}%`}}
              ></div>
           </div>

           <div className="text-end mt-1" style={{fontSize: '11px', color: remainingSpace < 102400 ? 'red' : 'green'}}>
              Remaining Space: {formatSize(remainingSpace)}
           </div>
        </div>

        <div className="mb-4">
          <label htmlFor="file-upload-input" className="form-label fw-semibold">
            Choose PDF Files:
          </label>
          <div className="mb-2">
            <input
              type="file"
              multiple
              onChange={handleFilesAppend}
              id="file-upload-input"
              className="form-control"
              accept=".pdf,application/pdf"
              disabled={remainingSpace <= 0} // Disable if 1MB is reached
            />
             <small className="text-muted d-block mt-1">
               <i className="bi bi-info-circle"></i> Cumulative size of all files (Existing + New) must not exceed 1 MB.
             </small>
          </div>
          
          {files.length > 0 ? (
            <>
              <div className="mt-3">
                <strong>New Files Selected ({files.length}):</strong>
              </div>
              <FileList 
                files={files} 
                onRemove={removeFile} 
              />
            </>
          ) : (
            <div className="text-muted mt-3 fst-italic text-center p-3 border border-dashed rounded">
              No new files selected yet.
            </div>
          )}
        </div>

        <div className="d-flex justify-content-end gap-2 mt-4">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReraDocUploadModal;