import React, { useState } from "react";
import "../pages/Water.css";
import { FileList } from "./FileList";
import Swal from "sweetalert2";

const PollutionDocUploadModal = ({
  show,
  onClose,
  files = [],
  setFiles,
  existingFilesSize = 0, // <--- NEW PROP FROM PARENT by vineeth on 19022026
  title = "Upload Documents",
}) => {
  const [errorMessage, setErrorMessage] = useState("");
  const [showError, setShowError] = useState(false);

  // File size limit constant (1MB) by vineeth on 19022026
  const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB in bytes by vineeth on 19022026

  // --- NEW: Calculate Total Size for the View ---
  // Calculate current total by vineeth on 19022026
  const newFilesTotal = files.reduce((sum, f) => sum + f.size, 0);
  const totalCombinedSize = existingFilesSize + newFilesTotal;
  const currentTotalSizeBytes = files.reduce((sum, file) => sum + file.size, 0);
  const currentTotalMB = (currentTotalSizeBytes / (1024 * 1024)).toFixed(2);
  const limitMB = (MAX_FILE_SIZE / (1024 * 1024)).toFixed(0);

  if (!show) return null;

  // Error Popup Component
  const ErrorPopup = () => {
    if (!showError) return null;

    return (
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 10000,
        }}
      >
        <div
          style={{
            backgroundColor: "white",
            borderRadius: "8px",
            padding: "40px",
            maxWidth: "400px",
            width: "90%",
            textAlign: "center",
            boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
          }}
        >
          <div
            style={{
              width: "80px",
              height: "80px",
              margin: "0 auto 20px",
              borderRadius: "50%",
              border: "4px solid #ef5350",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <path
                d="M18 6L6 18M6 6L18 18"
                stroke="#ef5350"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <h3
            style={{
              fontSize: "24px",
              fontWeight: "600",
              color: "#333",
              marginBottom: "12px",
            }}
          >
            Limit Exceeded
          </h3>

          {/* CHANGED: Now using the dynamic errorMessage state */}
          <p
            style={{
              fontSize: "16px",
              color: "#666",
              marginBottom: "24px",
              lineHeight: "1.5",
            }}
          >
            {errorMessage}
          </p>

          <button
            onClick={() => setShowError(false)}
            style={{
              backgroundColor: "#2196F3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              padding: "10px 40px",
              fontSize: "16px",
              fontWeight: "500",
              cursor: "pointer",
            }}
          >
            OK
          </button>
        </div>
      </div>
    );
  };

  const handleFilesAppend = (e) => {
    if (e.target.files) {
      const incomingFiles = Array.from(e.target.files);
      const incomingSize = incomingFiles.reduce((sum, f) => sum + f.size, 0);

      // Check: Stored on Server + Already picked New + Just now picked New
      if (totalCombinedSize + incomingSize > MAX_FILE_SIZE) {
        const remainingMB = (
          (MAX_FILE_SIZE - totalCombinedSize) /
          1024 /
          1024
        ).toFixed(2);

        Swal.fire({
          icon: "error",
          title: "Limit Exceeded",
          text: `Total size cannot exceed 1MB. You only have ${remainingMB} MB left.`,
        });
        e.target.value = "";
        return;
      }

      setFiles((prevFiles) => [...prevFiles, ...incomingFiles]);
      e.target.value = "";
    }
  };

  const removeFile = (index) => {
    setFiles((prevFiles) => prevFiles.filter((_, i) => i !== index));
  };

  return (
    <>
      <ErrorPopup />

      <div className="custom-modal-overlay">
        <div className="custom-modal">
          <h5 className="mb-4 border-bottom pb-2">{title}</h5>

          {/* --- NEW: STATUS BAR SECTION --- */}
          <div
            style={{
              backgroundColor: "#f8f9fa",
              padding: "10px 15px",
              borderRadius: "5px",
              marginBottom: "20px",
              border: "1px solid #dee2e6",
            }}
          >
            {/* <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "14px",
                marginBottom: "5px",
              }}
            >
              <span style={{ fontWeight: "600" }}>Total Uploaded:</span>
              <span
                style={{
                  color:
                    currentTotalSizeBytes >= MAX_FILE_SIZE ? "red" : "#2196F3",
                  fontWeight: "bold",
                }}
              >
                {currentTotalMB} MB / {limitMB} MB
              </span>
            </div> */}
            {/* ADD PROGRESS BAR HERE */}
            <div
              className="size-progress-container"
              style={{
                padding: "10px",
                background: "#f8f9fa",
                marginBottom: "15px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "12px",
                }}
              >
                <span>Total Storage Used:</span>
                <span>
                  {(totalCombinedSize / (1024 * 1024)).toFixed(2)} / 1 MB
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: "8px",
                  background: "#ddd",
                  borderRadius: "4px",
                  marginTop: "5px",
                }}
              >
                <div
                  style={{
                    width: `${Math.min((totalCombinedSize / MAX_FILE_SIZE) * 100, 100)}%`,
                    height: "100%",
                    background:
                      totalCombinedSize > MAX_FILE_SIZE * 0.9
                        ? "red"
                        : "#2196F3",
                    borderRadius: "4px",
                  }}
                ></div>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <label
              htmlFor="file-upload-input"
              className="form-label fw-semibold"
            >
              Choose Files:
            </label>
            <div className="mb-2">
              <input
                type="file"
                multiple
                onChange={handleFilesAppend}
                id="file-upload-input"
                className="form-control"
                accept="application/pdf"
              />
            </div>

            <FileList files={files} onRemove={removeFile} />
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
    </>
  );
};

export default PollutionDocUploadModal;
