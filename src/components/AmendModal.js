import React, { useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { API_DOC_URL } from "../config/Config";
import { useRef, useState } from "react";
import Swal from "sweetalert2";
import EmailAmendModal from "./EmailAmendModal";
import { toast } from "react-toastify";
import { Row, Col } from "react-bootstrap";
const FileSizeProgress = ({ currentSize, maxSize }) => {
  const currentTotalMB = (currentSize / (1024 * 1024)).toFixed(2);
  const limitMB = (maxSize / (1024 * 1024)).toFixed(0);
  const percentage = Math.min((currentSize / maxSize) * 100, 100);

  return (
    <div style={{
      backgroundColor: '#f8f9fa', padding: '10px 15px',
      borderRadius: '5px', marginBottom: '15px', border: '1px solid #dee2e6'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '5px' }}>
        <span style={{ fontWeight: '600' }}>Amendment Storage (Existing + New):</span>
        <span style={{ color: currentSize >= maxSize ? '#dc3545' : '#0d6efd', fontWeight: 'bold' }}>
          {currentTotalMB} MB / {limitMB} MB
        </span>
      </div>
      <div style={{ width: '100%', height: '8px', backgroundColor: '#e9ecef', borderRadius: '4px' }}>
        <div style={{
          width: `${percentage}%`, height: '100%',
          backgroundColor: currentSize >= maxSize * 0.9 ? '#dc3545' : '#0d6efd',
          borderRadius: '4px', transition: 'width 0.3s ease'
        }} />
      </div>
    </div>
  );
};

const AmendModal = ({
  show,
  onClose,
  amendData,
  setAmendData,
  onSubmit,
  onDeleteFile,
  onSendAmendEmail,
  emailAmendRecipients,
}) => {
  console.log("ammmmmmmmmm", amendData);

  const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB limit

  // Calculate current total: Existing (from backend) + New (selected in browser)
  const newFilesSize = (amendData.selectedFiles || []).reduce((sum, f) => sum + f.size, 0);
  const totalCurrentSize = (amendData.existingAmendSize || 0) + newFilesSize;

  const fileInputRef = useRef(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedAmendEmails, setSelectedAmendEmails] = useState([]);
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState({
    amendDate: "",
    comments: "",
  });


 

useEffect(() => {
  if (amendData.fromDate || amendData.todate) {
    setAmendData((prev) => ({
      ...prev,
      amendfromDate:  prev.fromDate || "",
      amendtoDate:  prev.todate || "",
    }));
  }
}, []);

  const calculateRange = (fromDate, toDate) => {
  if (!fromDate || !toDate) return "";

  const from = new Date(fromDate);
  const to = new Date(toDate);

  if (to < from) return "Invalid range";

  const diffTime = to - from;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  const months = Math.floor(diffDays / 30);
  const days = diffDays % 30;

  return `${months} months ${days} days`;
};

  const handleDeleteFile = async (docPath, idx) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this file?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      await onDeleteFile(docPath);

      setAmendData((prev) => {
        const updatedDocs = [...prev.existingDocs];
        const updatedNames = [...prev.existingNames];
        updatedDocs.splice(idx, 1);
        updatedNames.splice(idx, 1);
        return {
          ...prev,
          existingDocs: updatedDocs,
          existingNames: updatedNames,
        };
      });

      await Swal.fire({
        icon: "success",
        title: "Deleted!",
        text: "File deleted successfully.",
      });
    } catch (err) {
      console.error("Delete failed", err);
      await Swal.fire({
        icon: "error",
        title: "Failed",
        text: "Failed to delete the file. Please try again later.",
      });
    }
  };

  const validateForm = () => {
    let newErrors = {};

    if (!amendData.amendDate) {
      newErrors.amendDate = "Please enter Amendment Date";
    }

    if (!amendData.comments.trim()) {
      newErrors.comments = "Please enter Comments";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // const handleOpenEmailModal = () => {
  //   if (!validateForm()) return;

  //   setShowEmailModal(true);
  // };
  //---------------------------updated this handleopenemailmodal by rajakumari on 291225-------------------
  const handleOpenEmailModal = () => {
    // Validate all required fields
    let newErrors = {};
    let shouldScroll = false;

    if (!amendData.amendDate) {
      newErrors.amendDate = "Please enter Amendment Date";
    }

    if (!amendData.comments.trim()) {
      newErrors.comments = "Please enter Comments";
      shouldScroll = true; // Flag to scroll to comments
    }

    setErrors(newErrors);

    // If there are errors, show alert and scroll to comments field
    if (Object.keys(newErrors).length > 0) {
      // If comments error, scroll to comments field
      if (shouldScroll) {
        // Use setTimeout to ensure DOM is updated
        setTimeout(() => {
          const commentsTextarea = document.querySelector('textarea[name="comments"]') ||
            document.querySelector('textarea[placeholder*="Enter your amendment remarks"]');

          if (commentsTextarea) {
            commentsTextarea.focus();
            commentsTextarea.scrollIntoView({
              behavior: 'smooth',
              block: 'center'
            });
          }
        }, 100);
      }

      return;
    }

    // If validation passes, open email modal
    setShowEmailModal(true);
  };

  //---------------------------------------------------------------------------------------------------------------------

  // ✅ Handle Email Modal Submit
  const handleSendAmendEmail = async (amendEmailData) => {
    setLoading(true); // ⏳ START LOADING
    setShowEmailModal(false);

    try {
      await onSendAmendEmail(amendData, amendEmailData); // API call from parent
    } catch (error) {
      console.error("Email Send Failed:", error);
    }

    setLoading(false); // ⏳ STOP LOADING
  };

  const formatDate = (date) => {
    if (!date) return "";

    // Split date & time safely
    const [fullDate, time] = date.split(" ");

    const [y, m, d] = fullDate.split("-");

    // If no time → return only date
    return time ? `${d}-${m}-${y} ${time}` : `${d}-${m}-${y}`;
  };

  const receivedDateProcesses = [
    "Received TOR",
    "EC (Environmetal Clearance)",
    "Application for CFE",
    "Received CFE",
  ];


  const validateDateProcesses = [

    "EC (Environmetal Clearance)",
    "Received CFE",
    "Application for CFO"
  ];



  return (
    <>
      <Modal
        show={show}
        onHide={onClose} 
        dialogClassName="modal-dialog-scrollable"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Amend Process Data</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            {/* PLANT */}
            <Form.Group className="mb-3">
              <Form.Label>Plant</Form.Label>
              <Form.Control
                type="text"
                value={amendData.plant}
                className="form-control"
                readOnly
              />
            </Form.Group>

            {/* PROCESS */}
            <Form.Group className="mb-3">
              <Form.Label>Process</Form.Label>

              <Form.Control type="text" value={amendData.process} readOnly />
            </Form.Group>

            {/* APPLY DATE */}
            {/* APPLY DATE */}
            <Form.Group className="mb-3">
              <Form.Label>
                Apply Date
                <span style={{ color: "red" }}>*</span>
              </Form.Label>

              <Form.Control
                type="text"
                value={
                  amendData?.applyDate
                    ? formatDate(amendData.applyDate)
                    : formatDate(amendData?.amendDate) || ""
                }
                readOnly
              />

        
              {!amendData?.applyDate && amendData?.amendDate && (
                <Form.Text className="text-muted">
                  Showing Amendment Date as Apply Date was not available
                </Form.Text>
              )}
            </Form.Group>


                 <Form.Group className="mb-3">
              <Form.Label>
                Amendment Date
                {amendData.amendDecision === "Yes" && (
                  <span style={{ color: "red" }}>*</span>
                )}
              </Form.Label>

              <Form.Control
                type="date"
                value={amendData.amendDate}
                max={new Date().toISOString().split("T")[0]}
                readOnly={amendData.isExistingAmendment} // Make readonly if it's an existing amendment
                onChange={(e) => {
                  // Only allow changes if it's NOT an existing amendment
                  if (!amendData.isExistingAmendment) {
                    setAmendData((prev) => ({
                      ...prev,
                      amendDate: e.target.value,
                    }));
                  }
                }}
                className={amendData.isExistingAmendment ? "bg-light" : ""}
              />

              {errors.amendDate && (
                <div className="text-danger" style={{ fontSize: "14px" }}>
                  {errors.amendDate}
                </div>
              )}
            </Form.Group>

          
            {receivedDateProcesses.includes(amendData.process) && (
              <Form.Group className="mb-3">
                <Form.Label>Amendment Received Date</Form.Label>
                <Form.Control
                  type="date"
                  value={amendData.amendReceivedDate}
                  max={new Date().toISOString().split("T")[0]}
                 readOnly={amendData.isExistingAmendment} // ← Add this
                  onChange={(e) => {
                    // Only allow changes if it's NOT an existing amendment
                   if (!amendData.isExistingAmendment) {
                      setAmendData((prev) => ({
                        ...prev,
                        amendReceivedDate: e.target.value,
                      }));
                   }
                  }}
                  className={amendData.isExistingAmendment ? "bg-light" : ""} // ← Add this
                />
              </Form.Group>
            )}




{validateDateProcesses.includes(amendData.process) && (
  <Row>
    <Col md={6}>
      <Form.Group>
        <Form.Label>From Date</Form.Label>
        <Form.Control
          type="date"
          value={amendData.amendfromDate || ""}
          readOnly={amendData.isExistingFromDate}
          onChange={(e) => {
            const amendfromDate = e.target.value;

            setAmendData((prev) => {
              const updated = {
                ...prev,
                amendfromDate,
              };

              return {
                ...updated,
                amendDuration: calculateRange(
                  amendfromDate,
                  updated.amendtoDate
                ),
              };
            });
          }}
        />
      </Form.Group>
    </Col>

    <Col md={6}>
      <Form.Group>
        <Form.Label>To Date</Form.Label>
        <Form.Control
          type="date"
          value={amendData.amendtoDate || ""}
          readOnly={amendData.isExisitingToDate}
          onChange={(e) => {
            const amendtoDate = e.target.value;

            setAmendData((prev) => {
              const updated = {
                ...prev,
                amendtoDate,
              };

              return {
                ...updated,
                amendDuration: calculateRange(
                  updated.amendfromDate,
                  amendtoDate
                ),
              };
            });
          }}
        />
      </Form.Group>
    </Col>
  </Row>
)}

            



{validateDateProcesses.includes(amendData.process) && (
    <Row className="mt-3">
    <Col md={6}>
    <div>
      <Form.Label>Range</Form.Label>
      <div
        style={{
          padding: "10px 12px",
          borderRadius: "5px",
          background: amendData.amendDuration ? "#e9ecef" : "#f1f1f1",
          color: amendData.amendDuration ? "#6c757d" : "#000",
          border: "1px solid #ced4da",
          minHeight: "38px",
          display: "flex",
          alignItems: "center",
        }}
      >
        {amendData.amendDuration || "—"}
      </div>
    </div>
  </Col>

  <Col md={6}>
    <Form.Group className="mb-3">
      <Form.Label>Category</Form.Label>
      <Form.Control
        type="text"
        value={amendData.category}
        readOnly
      />
    </Form.Group>
  </Col>


</Row>
)}

            {/* NEW - AMENDMENT DROPDOWN LIST */}
            <Form.Group className="mb-3">
              <Form.Label>
                Amendment Dropdown List <span style={{ color: "red" }}>*</span>
              </Form.Label>
              <Form.Select
                value={amendData.amendDecision || "Yes"}
                onChange={(e) =>
                  setAmendData((prev) => ({
                    ...prev,
                    amendDecision: e.target.value,
                  }))
                }
              >
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </Form.Select>
            </Form.Group>

            {/* Conditional Radio Button for "Returns Submit" in Amend Modal */}
            {amendData.process ===
              "Comply EC conditions and submit half yearly returns and compliance Reports" && (
                <Form.Group className="mb-3">
                  <Form.Label>Returns Submit</Form.Label>
                  <div>
                    <Form.Check
                      inline
                      type="radio"
                      label="Yes"
                      name="amendReturnsSubmit" // Use a different name for amend modal to avoid conflicts
                      id="amendReturnsSubmitYes"
                      value="Yes"
                      checked={amendData.amendreturnsSubmitted === "Yes"}
                      onChange={(e) =>
                        setAmendData((prev) => ({
                          ...prev,
                          amendreturnsSubmitted: e.target.value,
                        }))
                      }
                    />
                    <Form.Check
                      inline
                      type="radio"
                      label="No"
                      name="amendReturnsSubmit"
                      id="amendReturnsSubmitNo"
                      value="No"
                      checked={amendData.amendreturnsSubmitted === "No"}
                      onChange={(e) =>
                        setAmendData((prev) => ({
                          ...prev,
                          amendreturnsSubmitted: e.target.value,
                        }))
                      }
                    />
                  </div>
                </Form.Group>
              )}

            <div className="mb-3">
              <strong>Previously Uploaded Amendment Files:</strong>
              <ul className="mb-2 list-unstyled">
                {amendData.existingDocs.map((docPath, idx) => {
                  const cleanedPath = docPath.replace(/[[\]'"%]/g, "").trim();
                  const displayName =
                    amendData.existingNames[idx]?.trim() ||
                    `Document ${idx + 1}`;

                  return (
                    <li
                      key={idx}
                      className="d-flex justify-content-between align-items-center mb-1 border p-2 rounded"
                    >
                      <a
                        href={`${API_DOC_URL}/storage/${cleanedPath}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {displayName}
                      </a>
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => handleDeleteFile(docPath, idx)}
                      >
                        Delete
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* <Form.Group className="mb-3">
              <Form.Label>Upload Document (PDF Only)</Form.Label>
              <FileSizeProgress currentSize={totalCurrentSize} maxSize={MAX_FILE_SIZE} />
              <Form.Control
                type="file"
                multiple
                accept="application/pdf"
                ref={fileInputRef}
                onChange={(e) => {
                  const files = Array.from(e.target.files);
   const MAX_FILE_SIZE = 1 * 1024 * 1024; 


                 const invalidFiles = files.filter(
                      (file) => file.type !== "application/pdf"
                    );
              
                    if (invalidFiles.length > 0) {


                      Swal.fire({
                        icon: 'error',
                        title: 'Invalid File Type',
                        text: 'File size should not be Larger!',
                    
                      });
                      
                      // Clear input
                      if (fileInputRef.current) {
                        fileInputRef.current.value = null;
                      }
                      return;
                    }


  const invalidSizeFiles = files.filter(
        (file) => file.size > MAX_FILE_SIZE
      );

        if (invalidSizeFiles.length > 0) {
              Swal.fire({
                icon: 'error',
               title: 'Invalid File Type',
              text: 'File size should not be Larger!',
                confirmButtonColor: '#3085d6',
              });
      
              if (fileInputRef.current) {
                fileInputRef.current.value = null;
              }
              return;
            }
      
                  // Add valid PDF files
                  setAmendData((prev) => ({
                    ...prev,
                    selectedFiles: [...prev.selectedFiles, ...files],
                  }));

                  // Clear the input after selection
                  if (fileInputRef.current) {
                    fileInputRef.current.value = null;
                  }
                }}
              />
            </Form.Group> */}

            <Form.Group className="mb-3">
            <Form.Label>Upload Document (PDF Only)</Form.Label>
            
            {/* Progress Bar Display */}
            <FileSizeProgress currentSize={totalCurrentSize} maxSize={MAX_FILE_SIZE} />

            <Form.Control
              type="file"
              multiple
              accept="application/pdf"
              ref={fileInputRef}
              onChange={(e) => {
                const files = Array.from(e.target.files);
                
                // 1. Check File Type
                const invalidFiles = files.filter(f => f.type !== "application/pdf");
                if (invalidFiles.length > 0) {
                  Swal.fire({ icon: 'error', title: 'Invalid Type', text: 'Only PDF files are allowed!' });
                  e.target.value = null;
                  return;
                }

                // 2. Check Total Cumulative Size
                const incomingSize = files.reduce((sum, f) => sum + f.size, 0);
                if (totalCurrentSize + incomingSize > MAX_FILE_SIZE) {
                  const remaining = ((MAX_FILE_SIZE - totalCurrentSize) / 1024 / 1024).toFixed(2);
                  Swal.fire({
                    icon: 'error',
                    title: 'Limit Exceeded',
                    text: `Total storage cannot exceed 1MB. You have ${remaining} MB remaining.`,
                  });
                  e.target.value = null;
                  return;
                }

                // Add files to state
                setAmendData((prev) => ({
                  ...prev,
                  selectedFiles: [...prev.selectedFiles, ...files],
                }));
                e.target.value = null;
              }}
            />
          </Form.Group>


            {amendData.selectedFiles.length > 0 && (
              <div className="mb-2">
                <strong>Files to Upload:</strong>
                <ul className="list-unstyled">
                  {amendData.selectedFiles.map((file, index) => (
                    <li
                      key={index}
                      className="d-flex justify-content-between align-items-center border p-2 rounded mb-1"
                    >
                      <span>{file.name}</span>
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => {
                          const updatedFiles = [...amendData.selectedFiles];
                          updatedFiles.splice(index, 1);
                          setAmendData((prev) => ({
                            ...prev,
                            selectedFiles: updatedFiles,
                          }));
                          fileInputRef.current.value = null; // ✅ clear file input
                        }}
                      >
                        Delete
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {amendData.oldComments && (
              <Form.Group className="mb-3">
                <Form.Label>Logs</Form.Label>

                <div
                  style={{
                    backgroundColor: "#e9ecef",
                    padding: "10px",
                    borderRadius: "5px",
                    height: "80px",
                    overflowY: "auto",
                    border: "1px solid #ced4da",
                  }}
                >
                  {(() => {
                    const raw = amendData.oldComments;

                    const isJSON =
                      (raw.startsWith("{") && raw.endsWith("}")) ||
                      (raw.startsWith("[") && raw.endsWith("]"));

                    // -------------------------
                    // 🔹 IF IT IS NOT JSON → SHOW LINE-BY-LINE BULLETED
                    // -------------------------
                    if (!isJSON) {
                      return raw
                        .split(/\r?\n/)
                        .filter((line) => line.trim() !== "")
                        .map((line, i) => (
                          <div
                            key={i}
                            style={{
                              display: "flex",
                              alignItems: "start",
                              gap: "6px",
                            }}
                          >
                            <span style={{ fontWeight: "bold" }}>•</span>
                            <span>{line.trim()}</span>
                          </div>
                        ));
                    }

                    // -------------------------
                    // 🔹 IF JSON → SHOW STRUCTURED
                    // -------------------------
                    try {
                      const logEntries = JSON.parse(raw);

                      if (
                        !Array.isArray(logEntries) ||
                        logEntries.length === 0
                      ) {
                        return <p>No detailed logs available.</p>;
                      }

                      return logEntries.map((entry, index) => (
                        <div key={index} className="mb-2">
                          <strong>Date:</strong> {formatDate(entry.date)} <br />
                          <strong>Comment:</strong> {entry.comment}
                          {index < logEntries.length - 1 && <hr />}
                        </div>
                      ));
                    } catch (error) {
                      console.error("JSON parse failed:", error);

                      return raw
                        .split(/\r?\n/)
                        .filter((line) => line.trim() !== "")
                        .map((line, i) => (
                          <div
                            key={i}
                            style={{
                              display: "flex",
                              alignItems: "start",
                              gap: "6px",
                            }}
                          >
                            <span style={{ fontWeight: "bold" }}>•</span>
                            <span>{line.trim()}</span>
                          </div>
                        ));
                    }
                  })()}
                </div>
              </Form.Group>
            )}

            {/* NEW COMMENTS */}
            {/* <Form.Group className="mb-3">
              <Form.Label>
                New Comments{" "}
                {amendData.amendDecision === "Yes" && (
                  <span style={{ color: "red" }}>*</span>
                )}
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={amendData.comments}
                onChange={(e) =>
                  setAmendData((prev) => ({
                    ...prev,
                    comments: e.target.value,
                  }))
                }
                placeholder="Enter your amendment remarks"
              />
              {errors.comments && (
                <div className="text-danger" style={{ fontSize: "14px" }}>{errors.comments}</div>
              )}
            </Form.Group> */}
            {/* //----------------------updated this form group comments by rajakumari on 291225------------------------- */}
            <Form.Group className="mb-3">
              <Form.Label>
                New Comments{" "}
                {amendData.amendDecision === "Yes" && (
                  <span style={{ color: "red" }}>*</span>
                )}
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="comments" // Add name attribute
                id="comments-textarea" // Add id attribute
                value={amendData.comments}
                onChange={(e) => {
                  setAmendData((prev) => ({
                    ...prev,
                    comments: e.target.value,
                  }));
                  // Clear error when user starts typing
                  if (errors.comments) {
                    setErrors((prev) => ({ ...prev, comments: "" }));
                  }
                }}
                placeholder="Enter your amendment remarks"
                isInvalid={!!errors.comments}
              />
              {errors.comments && (
                <div className="text-danger" style={{ fontSize: "14px" }}>
                  {errors.comments}
                </div>
              )}
            </Form.Group>
            {/* //---------------------------end-------------------------- */}
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={loading} // ✅ Disable Cancel during processing
          >
            Cancel
          </Button>

          <Button
            variant="primary"
            onClick={handleOpenEmailModal}
            disabled={loading} // ✅ Disable Send Email during processing
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2"></span>
                Processing...
              </>
            ) : (
              "Send Email"
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      <EmailAmendModal
        show={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        emailAmendRecipients={emailAmendRecipients}
        selectedAmendEmails={selectedAmendEmails}
        setSelectedAmendEmails={setSelectedAmendEmails}
        // onSendAmendEmail={handleEmailSubmit}
        onSendAmendEmail={handleSendAmendEmail}
        modalData={amendData}
      />
    </>
  );
};

export default AmendModal;
