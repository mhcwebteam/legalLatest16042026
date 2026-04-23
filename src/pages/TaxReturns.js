import React, { useState, useEffect, useContext } from 'react';
import { Row, Col, Button, Form, Modal } from 'react-bootstrap';
import axios from 'axios';
import { API_BASE_URL } from '../config/Config';
import CardWithHeader from '../components/CardWithHeader';
import { TabLabels, Tabs } from '../components/TabIcons';
import Swal from 'sweetalert2';
import '../pages/Amendment.css';
import { Context } from '../context/ContextData';
import { FaUpload } from 'react-icons/fa';
import PollutionDocUploadModal from '../components/PollutionDocUploadModal';
import DocumentModal from '../components/DocumentModal';
import ITDocumentModal from '../components/ITDocumentModal';

const TaxReturns = () => {
  const { totalMasterData = [] } = useContext(Context);

  const [modalData, setModalData] = useState({
    plant: '',
    approvalAuthority: '',
    categery: '',
    fromDate: '',
    endDate: '',
    pcbDuration:'',
    appliedPaidOn: '',
    dueDate: '',
    files: [],
    comments: '',
    amend: ''
  });


  console.log(modalData.fromDate, modalData.pcbDuration,"tttttttttttttt" )

  const [amendmentsList, setAmendmentsList] = useState([]);
  const [selectedAmendment, setSelectedAmendment] = useState("");
  const [currentAmendmentCategory, setCurrentAmendmentCategory] = useState("");

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [returnsData, setReturnsData] = useState([]);

  console.log(returnsData,"retrrrgffgg");
  const [activeButton, setActiveButton] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPlant, setSelectedPlant] = useState('');
  const [selectedAuthority, setSelectedAuthority] = useState('');
  
  const [newDocs, setNewDocs] = useState([]);
  const [showDocModal, setShowDocModal] = useState(false);
  const [modalDocs, setModalDocs] = useState([]);
  const [modalTitle, setModalTitle] = useState('');
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewData, setViewData] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState(null);
  const [recordsExist, setRecordsExist] = useState(false);
  const [selectedValidity, setSelectedValidity] = useState("");
  const [existingRecord, setExistingRecord] = useState(null);
  const [isCheckingRecords, setIsCheckingRecords] = useState(false);
  const [showRowEditModal, setShowRowEditModal] = useState(false);
const [validationErrors, setValidationErrors] = useState({
  fromDate: '',
  endDate: '',
  pcbDuration: '',
  appliedPaidOn: '',
  files: ''
});



  const returnsDataValidity = [
    "tax returns",
    "EC (Environmetal Clearance)",
    "Received CFE",
    "Application for CFO"
  ];

  // Sync selectedValidity with modalData.categery
  useEffect(() => {
    setModalData(prev => ({
      ...prev,
      categery: selectedValidity,
      endDate: "",
    }));
  }, [selectedValidity]);

  // Convert date from DD-MM-YYYY to YYYY-MM-DD for input fields
const convertToYYYYMMDD = (dateStr) => {
  if (!dateStr) return '';
  // If already in YYYY-MM-DD format
  if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) return dateStr;
  // Convert from DD-MM-YYYY to YYYY-MM-DD
  const parts = dateStr.split('-');
  if (parts.length === 3 && parts[0].length === 2 && parts[1].length === 2 && parts[2].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
};

  // Fetch PCB data to get from_date, to_date, and category
  useEffect(() => {
    const fetchPCBData = async () => {
      if (!selectedPlant || !selectedValidity || !selectedAuthority) {
        setExistingRecord(null);
        setCurrentAmendmentCategory("");
        setModalData(prev => ({ 
          ...prev, 
          fromDate: '', 
          endDate: '',
          amend: '',
          pcbDuration:''
        }));
        return;
      }

      // For tax returns, don't call PCB API
      if (selectedValidity === "tax returns") {
        setExistingRecord(null);
        setCurrentAmendmentCategory("");
        return;
      }

      try {
        const location = selectedPlant.trim().replace(/\s+/g, ' ');
        const process = selectedValidity.trim().replace(/\s+/g, ' ');
        
        const url = `${API_BASE_URL}/get-pcb-data?location=${encodeURIComponent(location)}&process=${encodeURIComponent(process)}`;
        
        const response = await axios.get(url);
        const data = response?.data;

        console.log("Fetched PCB data:", data);

        if (data && data.from_date && data.to_date) {
          setExistingRecord(data);
          setCurrentAmendmentCategory(data.category || '');
          
          setModalData(prev => ({
            ...prev,
            fromDate: convertToYYYYMMDD(data.from_date),  // Convert to YYYY-MM-DD
          endDate: convertToYYYYMMDD(data.to_date),
            amend: data.category || '',
            pcbDuration: data.duration,
          }));
        } else {
          setExistingRecord(null);
          setCurrentAmendmentCategory("");
          setModalData(prev => ({ 
            ...prev, 
            fromDate: '', 
            endDate: '',
            amend: '',
            pcbDuration:'',
          }));
        }
      } catch (error) {
        console.error("Error fetching PCB data:", error);
        setExistingRecord(null);
        setCurrentAmendmentCategory("");
      }
    };

    fetchPCBData();
  }, [selectedPlant, selectedValidity, selectedAuthority]);

  // Fetch amendments list and check existing records
  useEffect(() => {
    const fetchAmendmentsAndCheck = async () => {
      if (!selectedPlant || !selectedValidity || !selectedAuthority) {
        setAmendmentsList([]);
        setSelectedAmendment("");
        setRecordsExist(false);
        setReturnsData([]);
        return;
      }

      // For tax returns
      if (selectedValidity === "tax returns") {
        setAmendmentsList([]);
        setSelectedAmendment("");
        
        try {
          const normalize = (str) =>
            str?.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
          const url = `${API_BASE_URL}/tax-returns-selectedplant/filter?PLANT=${encodeURIComponent(normalize(selectedPlant))}&APPROVAL_AUTHORITY=${encodeURIComponent(normalize(selectedAuthority))}&CATEG=${encodeURIComponent(normalize(selectedValidity))}`;
          const response = await axios.get(url);
          const data = response?.data?.ITReturns || [];
          setRecordsExist(data.length > 0);
        } catch (error) {
          console.error("Error checking tax returns:", error);
          setRecordsExist(false);
        }
        return;
      }

      // For non-tax returns - just check if current amendment already exists
      try {
        const normalize = (str) =>
          str?.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();

        // Get all records from tax_returns table for this process
        const url = `${API_BASE_URL}/tax-returns-selectedplant/filter?PLANT=${encodeURIComponent(normalize(selectedPlant))}&APPROVAL_AUTHORITY=${encodeURIComponent(normalize(selectedAuthority))}&CATEG=${encodeURIComponent(normalize(selectedValidity))}`;
        
        const response = await axios.get(url);
        const existingRecords = response?.data?.ITReturns || [];

        // Check if current amendment already exists
        const amendmentExists = existingRecords.some(
          record => record.AMD_CATEGORY === currentAmendmentCategory
        );
        
        setRecordsExist(amendmentExists);
        
        // Set selected amendment to current one from PCB
        if (currentAmendmentCategory) {
          setSelectedAmendment(currentAmendmentCategory);
          setModalData(prev => ({ ...prev, amend: currentAmendmentCategory }));
        }
        
      } catch (error) {
        console.error("Error checking amendments:", error);
        setRecordsExist(false);
      }
    };

    fetchAmendmentsAndCheck();
  }, [selectedPlant, selectedValidity, selectedAuthority, currentAmendmentCategory]);

  const isTaxReturns = selectedValidity === "tax returns";

  const handlePlantChange = (value) => {
    setSelectedPlant(value);
    setModalData(prev => ({ ...prev, plant: value }));
    setActiveButton('');
    setShowTable(false);
    setShowCreateForm(false);
    setReturnsData([]);
      setValidationErrors({});
  };

  const handleAuthorityChange = (value) => {
    setSelectedAuthority(value);
    setModalData(prev => ({ ...prev, approvalAuthority: value }));
    setActiveButton('');
    setShowTable(false);
    setShowCreateForm(false);
    setReturnsData([]);
  };

  const handleCategoryChange = (value) => {
    setSelectedValidity(value);
    setActiveButton('');
    setShowTable(false);
    setShowCreateForm(false);
    setReturnsData([]);
    setSelectedAmendment("");
  };

  const resetForm = () => {
    setModalData({
      plant: selectedPlant,
      approvalAuthority: selectedAuthority,
      categery: selectedValidity,
      fromDate: existingRecord?.from_date || '',
      endDate: existingRecord?.to_date || '',
      pcbDuration: existingRecord?.duration || '',
      appliedPaidOn: '',
      amend: selectedAmendment,
      dueDate: '',
      files: [],
      comments: '',
    });
    setNewDocs([]);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  };

  const handleCreate = () => {
    if (!selectedPlant) {
      Swal.fire('Error', 'Please select a plant first', 'error');
      return;
    }
    if (!selectedAuthority) {
      Swal.fire('Error', 'Please select approval authority first', 'error');
      return;
    }
    if (!selectedValidity) {
      Swal.fire('Error', 'Please select Process first', 'error');
      return;
    }
    
    // For non-tax returns, check if amendment exists
    if (!isTaxReturns && !currentAmendmentCategory) {
      Swal.fire('Error', 'No amendment data available from PCB', 'error');
      return;
    }

    // Check if already exists
    if (recordsExist) {
      Swal.fire('Info', `${currentAmendmentCategory || 'Record'} already exists for this combination`, 'info');
      return;
    }

    setModalData(prev => ({
      ...prev,
      categery: selectedValidity,
      amend: currentAmendmentCategory
    }));

    setShowCreateForm(true);
    setShowTable(false);
  };

  const handleSubmit = async () => {
    console.log("Submitting with:", modalData);
    
   let errors = {
    fromDate: '',
    endDate: '',
    appliedPaidOn: '',
    files: '',
    dueDate:'',
    
  
  };
  let hasError = false;

  if (!modalData.fromDate) {
    errors.fromDate = 'From Date is required';
    hasError = true;
  }
  if (!modalData.endDate) {
    errors.endDate = 'End Date is required';
    hasError = true;
  }
  if (!modalData.appliedPaidOn) {
    errors.appliedPaidOn = 'Applied/Paid On is required';
    hasError = true;
  }

    if (!modalData.dueDate) {
    errors.dueDate = 'due Date is required';
    hasError = true;
  }

  


  if (newDocs.length === 0) {
    errors.files = 'Please upload at least one document';
    hasError = true;
  }

  setValidationErrors(errors);

  // If validation failed, stop here (no alert)
  if (hasError) {
    return;
  }

    setIsSubmitting(true);
    try {
      const formPayload = new FormData();
      formPayload.append("PLANT", modalData.plant);
      formPayload.append("APPROVAL_AUTHORITY", modalData.approvalAuthority);
      formPayload.append("CATEG", modalData.categery);
      formPayload.append("FROM_DATE", modalData.fromDate);
      formPayload.append("END_DATE", modalData.endDate);
      
      formPayload.append("APPLIED_PAID_ON", modalData.appliedPaidOn);
      formPayload.append("COMMENTS", modalData.comments);
         formPayload.append("DUE_DATE", modalData.dueDate);
 formPayload.append("DUR", modalData.pcbDuration || '');
   


      
      if (!isTaxReturns && modalData.amend) {
        formPayload.append("AMD_CATEGORY", modalData.amend);
      }

      newDocs.forEach((file) => {
        formPayload.append("FILES[]", file);
      });

      await axios.post(`${API_BASE_URL}/it-returns-Store`, formPayload, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    

  

               await Swal.fire({
            icon: "success",
            title:"Submitted!",
            text: "Compliance submitted successfully!",
            timer: 1500,
            showConfirmButton: false,
          });

      resetForm();
      setNewDocs([]);
      setShowCreateForm(false);
      setActiveButton('');
      setRecordsExist(true);
        setValidationErrors({});
      handleView();
    } catch (error) {
      console.error("Error submitting form:", error);
      Swal.fire('Error', 'Failed to submit tax return', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };





  const handleAdd = async () => {
    if (!selectedPlant || !selectedAuthority || !selectedValidity) {
      Swal.fire('Error', 'Please select all fields first', 'error');
      return;
    }

    try {
      const normalize = (str) =>
        str?.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();

      let url = `${API_BASE_URL}/tax-returns-selectedplant/filter?PLANT=${encodeURIComponent(normalize(selectedPlant))}&APPROVAL_AUTHORITY=${encodeURIComponent(normalize(selectedAuthority))}&CATEG=${encodeURIComponent(normalize(selectedValidity))}`;
      
      if (!isTaxReturns && currentAmendmentCategory) {
        url += `&AMD_CATEGORY=${encodeURIComponent(normalize(currentAmendmentCategory))}`;
      }

      const response = await axios.get(url);
      const data = response?.data?.ITReturns || [];

      if (data.length === 0) {
        Swal.fire('Info', 'No existing records found.', 'info');
        return;
      }

      setReturnsData(data);
      setShowTable(true);
      setShowCreateForm(false);
      setActiveButton('add');

      const lastRecord = data[data.length - 1];
      const lastEndDate = lastRecord.END_DATE || '';

      let nextFromDate = '';
      if (lastEndDate) {
        const dateObj = new Date(lastEndDate);
        dateObj.setDate(dateObj.getDate() + 1);
        nextFromDate = dateObj.toISOString().split("T")[0];
      }

      let calculatedEndDate = '';
      if (nextFromDate && isTaxReturns) {
        const dateObj = new Date(nextFromDate);
        dateObj.setMonth(dateObj.getMonth() + 6);
        dateObj.setDate(dateObj.getDate() - 1);
        calculatedEndDate = dateObj.toISOString().split("T")[0];
      }

      setModalData({
        plant: selectedPlant,
        approvalAuthority: selectedAuthority,
        categery: selectedValidity,
        fromDate: nextFromDate,
        endDate: calculatedEndDate,
        appliedPaidOn: '',
        dueDate: '',
        files: [],
        comments: '',
        amend: currentAmendmentCategory
      });

      setShowAddModal(true);
    } catch (error) {
      console.error("Error fetching data:", error);
      Swal.fire('Error', 'Failed to fetch tax returns', 'error');
    }
  };

  const handleView = async () => {
    if (!selectedPlant || !selectedAuthority || !selectedValidity) {
      Swal.fire('Error', 'Please select all fields first', 'error');
      return;
    }

    try {
      const normalize = (str) =>
        str?.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();

      let url = `${API_BASE_URL}/tax-returns-selectedplant/filter?PLANT=${encodeURIComponent(normalize(selectedPlant))}&APPROVAL_AUTHORITY=${encodeURIComponent(normalize(selectedAuthority))}&CATEG=${encodeURIComponent(normalize(selectedValidity))}`;
      
      if (!isTaxReturns && currentAmendmentCategory) {
        url += `&AMD_CATEGORY=${encodeURIComponent(normalize(currentAmendmentCategory))}`;
      }

      const response = await axios.get(url);
      const data = response?.data?.ITReturns || [];
      
      setReturnsData(data);
      setShowTable(true);
      setShowCreateForm(false);
      setShowAddModal(false);
      setActiveButton('view');
    } catch (error) {
      console.error("Error fetching data:", error);
      Swal.fire('Error', 'Failed to fetch tax returns', 'error');
    }
  };

  const handleViewRecord = (item) => {
    setViewData(item);
    setShowViewModal(true);
  };

  const handleViewDocs = (item) => {
    try {
      const fileList = item.FILES || [];
      let files = [];
      if (typeof fileList === 'string') {
        try {
          files = JSON.parse(fileList);
        } catch (e) {
          files = [fileList];
        }
      } else if (Array.isArray(fileList)) {
        files = fileList;
      }

      const docs = files.map((filePath, index) => ({
        DOC_NAME: filePath.split('/').pop() || `Document ${index + 1}`,
        DOC_PATH: filePath,
      }));

      if (docs.length === 0) {
        Swal.fire("Info", "No documents available for this record", "info");
        return;
      }

      setModalDocs(docs);
      setModalTitle(`${item.PLANT} - Documents`);
      setShowDocModal(true);
    } catch (e) {
      console.error("Error parsing documents:", e);
      Swal.fire("Error", "Failed to load documents", "error");
    }
  };

  const getButtonStyle = (buttonType) => {
    const baseStyle = {
      transition: 'all 0.3s ease',
    };

    if (activeButton === buttonType) {
      return {
        ...baseStyle,
        backgroundColor: '#0056b3',
        borderColor: '#004085',
        transform: 'scale(1.05)',
        boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
      };
    }

    return baseStyle;
  };

  return (
    <div style={{ padding: '3px' }}>
      <CardWithHeader title="Compliance Section">
        <Row className="align-items-end">
          <Col md={3}>
            <Form.Group>
              <Form.Label style={{ fontWeight: '600', fontSize: '14px' }}>
                Select Plant
              </Form.Label>
              <Form.Select
                value={selectedPlant}
                onChange={(e) => handlePlantChange(e.target.value)}
                style={{ border: '1px solid #7b2cbf' }}
                className="form-select-sm"
              >
                <option value="">-- Select Plant --</option>
                {Array.isArray(totalMasterData) &&
                  totalMasterData.map((ele, index) => (
                    <option key={index} value={ele.LOC}>
                      {ele.LOC}
                    </option>
                  ))}
              </Form.Select>
            </Form.Group>
          </Col>

          <Col md={2}>
            <Form.Group>
              <Form.Label style={{ fontWeight: '600', fontSize: '14px' }}>
                Approval Authority
              </Form.Label>
              <Form.Select
                className="form-select-sm"
                value={selectedAuthority}
                onChange={(e) => handleAuthorityChange(e.target.value)}
                style={{ border: '1px solid #7b2cbf' }}
              >
                <option value="">Select Authority</option>
                {Object.entries(Tabs)
                  .filter((_, index) => index === 0)
                  .map(([key, label]) => (
                    <option key={key} value={label}>
                      {label}
                    </option>
                  ))}
              </Form.Select>
            </Form.Group>
          </Col>

          <Col md={2}>
            <Form.Group>
              <Form.Label style={{ fontWeight: '600', fontSize: '14px' }}>
                Process
              </Form.Label>
              <Form.Select
                className="form-select-sm"
                value={selectedValidity}
                onChange={(e) => handleCategoryChange(e.target.value)}
                style={{ border: '1px solid #7b2cbf' }}
              >
                <option value="">Select Category</option>
                {returnsDataValidity.map((item, index) => (
                  <option key={index} value={item}>
                    {item}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>

          {/* Show Amendment as disabled field (not dropdown) */}
          {selectedValidity && selectedValidity !== "tax returns" && currentAmendmentCategory && (
            <Col md={2}>
              <Form.Group>
                <Form.Label style={{ fontWeight: '600', fontSize: '14px' }}>
                  Stage
                </Form.Label>
              <Form.Control
  type="text"
  className="form-control-sm"
  value={currentAmendmentCategory}
  disabled
  style={{
    height: "30px",   
     width: "140px" ,      // 👈 reduce height
    padding: "2px 6px",      // 👈 tighter padding
    fontSize: "12px",        // 👈 smaller text
    backgroundColor: "#e9ecef",
    border: "1px solid #7b2cbf"
  }}
/>
              </Form.Group>
            </Col>
          )}

          <Col 
          md={
            selectedValidity && selectedValidity !== "tax returns" && currentAmendmentCategory 
              ? (recordsExist ? 2 : 3)
              : 4
          }
          >
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {!recordsExist && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCreate}
                  style={getButtonStyle('create')}
                  disabled={!selectedPlant || !selectedAuthority || !selectedValidity || (!isTaxReturns && !currentAmendmentCategory)}
                  title={!selectedPlant || !selectedAuthority || !selectedValidity ? "Please select all fields first" : ""}
                >
                  <i className="fas fa-plus me-2"></i>CREATE
                </Button>
              )}
              
        
            

              <Button
                variant="info"
                size="sm"
                onClick={handleView}
                style={getButtonStyle('view')}
                disabled={!selectedPlant || !selectedAuthority || !selectedValidity}
              >
                <i className="fas fa-eye me-2"></i>VIEW
              </Button>
              <Button
                variant="success"
                size="sm"
                onClick={handleAdd}
                style={getButtonStyle('add')}
                disabled={!selectedPlant || !selectedAuthority || !selectedValidity}
              >
                <i className="fas fa-plus me-2"></i>ADD
              </Button>
            </div>
          </Col>
        </Row>
      </CardWithHeader>

      {/* Create Form Modal */}
      {showCreateForm && (
        <div style={{
          backgroundColor: '#e2e1ebff',
          borderRadius: '8px',
          padding: '30px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          marginTop: '8px',
          maxWidth: '900px',
          marginLeft: '250px'
        }}>
          <h5 style={{ marginBottom: '20px', color: '#7b2cbf' }}>
            <i className="fas fa-file-invoice me-2"></i>Create {modalData.categery}
          </h5>

     <Form>
  <Row>
    <Col md={4}>
      <Form.Group className="mb-3">
        <Form.Label>Plant</Form.Label>
        <Form.Control type="text" value={modalData.plant} readOnly />
      </Form.Group>
    </Col>
    <Col md={4}>
      <Form.Group className="mb-3">
        <Form.Label>Approval Authority</Form.Label>
        <Form.Control type="text" value={modalData.approvalAuthority} readOnly />
      </Form.Group>
    </Col>
    <Col md={4}>
      <Form.Group className="mb-3">
        <Form.Label>Process</Form.Label>
        <Form.Control type="text" value={modalData.categery} readOnly />
      </Form.Group>
    </Col>
  </Row>

  <Row>
    {modalData.amend && !isTaxReturns && (
      <Col md={3}>
        <Form.Group className="mb-3">
          <Form.Label>Stage</Form.Label>
          <Form.Control type="text" value={modalData.amend} readOnly />
        </Form.Group>
      </Col>
    )}

    <Col md={isTaxReturns ? 3 : 3}>
      <Form.Group className="mb-3">
        <Form.Label>From Date <span style={{ color: "red" }}>*</span></Form.Label>
        <Form.Control
          type="date"
          value={modalData.fromDate}
          disabled={!isTaxReturns}
          onChange={(e) => {
            if (!isTaxReturns) return;
            const fromDate = e.target.value;
            if (!fromDate) {
              setModalData((prev) => ({ ...prev, fromDate: "", endDate: "" }));
              setValidationErrors(prev => ({ ...prev, fromDate: '' }));
              return;
            }
            const dateObj = new Date(fromDate);
            if (isNaN(dateObj)) return;
            const endDateObj = new Date(dateObj);
            endDateObj.setMonth(endDateObj.getMonth() + 6);
            endDateObj.setDate(endDateObj.getDate() - 1);
            const formattedEndDate = endDateObj.toISOString().split("T")[0];
            setModalData((prev) => ({ ...prev, fromDate, endDate: formattedEndDate }));
            setValidationErrors(prev => ({ ...prev, fromDate: '' }));
          }}
          className={validationErrors.fromDate ? "is-invalid" : ""}
        />
        {validationErrors.fromDate && (
          <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
            {validationErrors.fromDate}
          </div>
        )}
      </Form.Group>
    </Col>

    <Col md={isTaxReturns ? 3 : 3}>
      <Form.Group className="mb-3">
        <Form.Label>End Date <span style={{ color: "red" }}>*</span></Form.Label>
        <Form.Control
          type="date"
          value={modalData.endDate}
          disabled={!isTaxReturns}
        
          onChange={(e) => {
            if (!isTaxReturns) return;
            setModalData((prev) => ({ ...prev, endDate: e.target.value }));
            setValidationErrors(prev => ({ ...prev, endDate: '' }));
          }}
          className={validationErrors.endDate ? "is-invalid" : ""}
        />
        {validationErrors.endDate && (
          <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
            {validationErrors.endDate}
          </div>
        )}
      </Form.Group>
    </Col>

  {  !isTaxReturns &&  <Col md={3}>
        <Form.Group className="mb-3">
          <Form.Label>Range</Form.Label>
         <Form.Control
  type="text"
  value={modalData.pcbDuration || ""}
  readOnly
/>
        
        </Form.Group>
      </Col>}
 
  
  </Row>

  <Row>

         <Col md={3}>
        <Form.Group className="mb-3">
          <Form.Label>Next Due Date <span style={{ color: "red" }}>*</span></Form.Label>
          <Form.Control
            type="date"
            value={modalData.dueDate || ""}
            onChange={(e) => {
              setModalData((prev) => ({ ...prev, dueDate: e.target.value }));
              setValidationErrors(prev => ({ ...prev, dueDate: '' }));
            }}
            className={validationErrors.dueDate ? "is-invalid" : ""}
          />
          {validationErrors.dueDate && (
            <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
              {validationErrors.dueDate}
            </div>
          )}
        </Form.Group>
      </Col>

    <Col md={3}>
      <Form.Group className="mb-3">
        <Form.Label>Applied/Paid On <span style={{ color: 'red' }}>*</span></Form.Label>
        <Form.Control
          type="date"
          value={modalData.appliedPaidOn}
          onChange={(e) => {
            setModalData(prev => ({ ...prev, appliedPaidOn: e.target.value }));
            setValidationErrors(prev => ({ ...prev, appliedPaidOn: '' }));
          }}
          className={validationErrors.appliedPaidOn ? "is-invalid" : ""}
        />
        {validationErrors.appliedPaidOn && (
          <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
            {validationErrors.appliedPaidOn}
          </div>
        )}
      </Form.Group>
    </Col>

    <Col md={3}>
      <div className="form-field">
        <label className="field-label">
          <FaUpload className="label-icon" /> Upload Documents*
        </label>
        <div className="upload-container">
          <button
            type="button"
            className={`upload-button ${validationErrors.files ? 'is-invalid' : ''}`}
            onClick={() => setShowUploadModal(true)}
            style={validationErrors.files ? { borderColor: '#dc3545' } : {}}
          >
            <FaUpload className="upload-icon" />
            Upload Files
            {newDocs.length > 0 && (
              <span className="upload-count">({newDocs.length} files)</span>
            )}
          </button>
        </div>
        {validationErrors.files && (
          <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
            {validationErrors.files}
          </div>
        )}
      </div>
    </Col>

    <Col md={3}>
      <Form.Group className="mb-3">
        <Form.Label>Comments</Form.Label>
        <Form.Control
          as="textarea"
          rows="2"
          value={modalData.comments}
          onChange={(e) => setModalData(prev => ({ ...prev, comments: e.target.value }))}
          placeholder="Enter your comments here..."
        />
      </Form.Group>
    </Col>
  </Row>

  <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
    <Button variant="secondary" onClick={() => { setShowCreateForm(false); setActiveButton(''); setValidationErrors({}); }} disabled={isSubmitting}>
      Cancel
    </Button>
    <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
      {isSubmitting ? (
        <><span className="spinner-border spinner-border-sm me-2"></span>Submitting...</>
      ) : (
        <><i className="fas fa-save me-2"></i>Submit</>
      )}
    </Button>
  </div>
</Form>
        </div>
      )}

      {/* View Table */}
      {showTable && (
        <div style={{
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          marginTop: '20px',
          height: 'calc(100vh - 250px)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {returnsData.length === 0 ? (
            <div className="alert alert-info m-3">No records found for the selected criteria.</div>
          ) : (
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto' }}>
              <table className="table table-hover table-sm compact-table" style={{ marginBottom: '0' }}>
                <thead className='custom-thead'>
                  <tr>
                    <th>S.No</th>
                    <th>Plant Name</th>
                    <th>Approval Authority</th>
                    <th>Process</th>
                    <th>Stage</th>
                    <th>From Date</th>
                    <th>End Date</th>
                   <th> Next Due Date</th>
                 
                    <th>Document</th>
                    <th>Comments</th>
                    <th>Action</th>

                  </tr>
                </thead>
                <tbody>
                  {returnsData.map((item, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td><em>{item.PLANT}</em></td>
                      <td>{item?.APPROVAL_AUTHORITY || '-'}</td>
                      <td>{item?.CATEG || '-'}</td>
                      <td>{item?.AMD_CATEGORY || '-'}</td>
                      <td>{formatDate(item?.FROM_DATE || '-')}</td>
                      <td>{formatDate(item?.END_DATE || '-')}</td>
                         <td>{formatDate(item?.DUE_DATE || '-')}</td> 
                     
                      <td>
                        {item?.FILES && item.FILES.length > 0 ? (
                          <button className="btn btn-outline-primary btn-sm" onClick={() => handleViewDocs(item)} title="View Documents">
                            <i className="fas fa-file-alt"></i>
                          </button>
                        ) : '-'}
                      </td>
                      <td>{item?.COMMENTS || '-'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button className="btn btn-outline-success btn-sm" onClick={() => handleViewRecord(item)} title="View Record">
                            <i className="fas fa-eye"></i>
                          </button>
                        
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Modal */}
    <Modal show={showAddModal} onHide={() => { setShowAddModal(false); setActiveButton(''); resetForm(); setValidationErrors({}); }} size="lg">
     <Modal.Header closeButton>
    <Modal.Title> Add {modalData?.categery || 'Tax Return'} View</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    <Form>
      <Row><Form.Group className="mb-3"><Form.Label>Plant</Form.Label><Form.Control type="text" value={modalData.plant} readOnly /></Form.Group></Row>
      <Row><Form.Group className="mb-3"><Form.Label>Approval Authority</Form.Label><Form.Control type="text" value={modalData.approvalAuthority} readOnly /></Form.Group></Row>
      <Row><Form.Group className="mb-3"><Form.Label>Process</Form.Label><Form.Control type="text" value={modalData.categery} readOnly /></Form.Group></Row>
      {!isTaxReturns && modalData.amend && (
        <Row><Form.Group className="mb-3"><Form.Label>Stage</Form.Label><Form.Control type="text" value={modalData.amend} readOnly /></Form.Group></Row>
      )}
      
      <Row>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>From Date <span style={{ color: "red" }}>*</span></Form.Label>
            <Form.Control 
              type="date" 
              value={modalData.fromDate} 
              onChange={(e) => {
                const fromDate = e.target.value;
                if (!fromDate) { 
                  setModalData((prev) => ({ ...prev, fromDate: "", endDate: "" }));
                  setValidationErrors(prev => ({ ...prev, fromDate: '' }));
                  return; 
                }
                const dateObj = new Date(fromDate);
                if (isNaN(dateObj)) return;
                let formattedEndDate = "";
                if (isTaxReturns) {
                  const endDateObj = new Date(dateObj);
                  endDateObj.setMonth(endDateObj.getMonth() + 6);
                  endDateObj.setDate(endDateObj.getDate() - 1);
                  formattedEndDate = endDateObj.toISOString().split("T")[0];
                }
                setModalData((prev) => ({ ...prev, fromDate, endDate: formattedEndDate }));
                setValidationErrors(prev => ({ ...prev, fromDate: '' }));
              }} 
              className={validationErrors.fromDate ? "is-invalid" : ""}
            />
            {validationErrors.fromDate && (
              <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
                {validationErrors.fromDate}
              </div>
            )}
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>End Date <span style={{ color: 'red' }}>*</span></Form.Label>
            <Form.Control 
              type="date" 
              value={modalData.endDate} 
              onChange={(e) => {
                setModalData(prev => ({ ...prev, endDate: e.target.value }));
                setValidationErrors(prev => ({ ...prev, endDate: '' }));
              }}
              className={validationErrors.endDate ? "is-invalid" : ""}
            />
            {validationErrors.endDate && (
              <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
                {validationErrors.endDate}
              </div>
            )}
          </Form.Group>
        </Col>
      </Row>

      <Row>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Applied/Paid On <span style={{ color: 'red' }}>*</span></Form.Label>
            <Form.Control 
              type="date" 
              value={modalData.appliedPaidOn} 
              onChange={(e) => {
                setModalData(prev => ({ ...prev, appliedPaidOn: e.target.value }));
                setValidationErrors(prev => ({ ...prev, appliedPaidOn: '' }));
              }}
              className={validationErrors.appliedPaidOn ? "is-invalid" : ""}
            />
            {validationErrors.appliedPaidOn && (
              <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
                {validationErrors.appliedPaidOn}
              </div>
            )}
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Due Date</Form.Label>
            <Form.Control 
              type="date" 
              value={modalData.dueDate || ""} 
              onChange={(e) => setModalData(prev => ({ ...prev, dueDate: e.target.value }))}
            />
          </Form.Group>
        </Col>
      </Row>

      <Row>
        <Form.Group className="mb-3">
          <Form.Label><FaUpload className="me-2" />Upload Documents <span style={{ color: "red" }}>*</span></Form.Label>
          <Form.Control 
            type="file" 
            multiple 
            onChange={(e) => { 
              const files = Array.from(e.target.files); 
              setNewDocs((prev) => [...prev, ...files]);
              setValidationErrors(prev => ({ ...prev, files: '' }));
            }}
            className={validationErrors.files ? "is-invalid" : ""}
          />
          {validationErrors.files && (
            <div className="text-danger" style={{ fontSize: "12px", marginTop: "5px" }}>
              {validationErrors.files}
            </div>
          )}
          {newDocs.length > 0 && (
            <ul className="mt-2 list-unstyled">
              {newDocs.map((file, index) => (
                <li key={index} style={{ fontSize: "14px" }}>📄 {file.name}</li>
              ))}
            </ul>
          )}
        </Form.Group>
      </Row>

      <Row>
        <Form.Group className="mb-3">
          <Form.Label>Comments</Form.Label>
          <Form.Control 
            as="textarea" 
            rows="2" 
            value={modalData.comments} 
            onChange={(e) => setModalData(prev => ({ ...prev, comments: e.target.value }))} 
            placeholder="Enter your comments here..." 
          />
        </Form.Group>
      </Row>
    </Form>
  </Modal.Body>
  <Modal.Footer>
    <Button variant="secondary" onClick={() => { setShowAddModal(false); resetForm(); setActiveButton(''); setValidationErrors({}); }} disabled={isSubmitting}>Cancel</Button>
    <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
      {isSubmitting ? <><span className="spinner-border spinner-border-sm me-2"></span>Submitting...</> : <><i className="fas fa-save me-2"></i>Submit</>}
    </Button>
  </Modal.Footer>
</Modal>

      {/* View Details Modal */}
      <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg">
        <Modal.Header closeButton>
    <Modal.Title>{viewData?.CATEG || 'Tax Return'} View</Modal.Title>
  </Modal.Header>

        <Modal.Body>
          {viewData && (
            <div>
              <div><strong>Plant:</strong> {viewData.PLANT}</div>
              <div className="mt-2"><strong>Process:</strong> {viewData.CATEG || '-'}</div>
              {viewData.AMD_CATEGORY && <div className="mt-2"><strong>Stage:</strong> {viewData.AMD_CATEGORY}</div>}
              <Row className="mt-3">
                <Col md={6}><div><strong>From Date:</strong> {formatDate(viewData?.FROM_DATE)}</div></Col>
                <Col md={6}><div><strong>End Date:</strong> {formatDate(viewData?.END_DATE)}</div></Col>
              </Row>
              <Row className="mt-3"><div><strong>Applied/Paid On:</strong> {formatDate(viewData.APPLIED_PAID_ON)}</div></Row>
              <Row className="mt-3"><div><strong>Comments:</strong> {viewData.COMMENTS || '-'}</div></Row>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button></Modal.Footer>
      </Modal>

   

      {/* Edit Modal (legacy) */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)}>
        <Modal.Header closeButton><Modal.Title>Edit Tax Return</Modal.Title></Modal.Header>
        <Modal.Body>
          {editData && (
            <Form>
              <Form.Group className="mb-3">
                <Form.Label>Comments</Form.Label>
                <Form.Control as="textarea" rows={3} value={editData.COMMENTS || ''} onChange={(e) => setEditData({ ...editData, COMMENTS: e.target.value })} />
              </Form.Group>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button></Modal.Footer>
      </Modal>

      {/* Document Modals */}
      <ITDocumentModal show={showDocModal} onClose={() => setShowDocModal(false)} title={modalTitle} docs={modalDocs} />
      <PollutionDocUploadModal show={showUploadModal} onClose={() => setShowUploadModal(false)} files={newDocs} setFiles={setNewDocs} title="Upload Application Documents" />
    </div>
  );
};

export default TaxReturns;