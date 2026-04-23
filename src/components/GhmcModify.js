import React, { useEffect, useState, useContext } from "react";
import { Nav, Form, Button, Row, Col, Alert } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config/Config";
import { FaArrowLeft, FaCheckCircle, FaUpload } from "react-icons/fa";
import { Context } from "../context/ContextData";
import ReusableDialog from "./ReusableDialog";
import ProjectInfoHeader from "./ProjectInfoHeader";
import WaterDocUploadModal from "./WaterDocUploadModal";
import PreviousGhmcDocs from "./PreviousGhmcDocs";
import { getMasterByLoc } from "../api/Api";
import EmailSelectionModal from "./EmailModal";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import FeePaidAdditionalDetails from "./FeePaidAdditionalDetails";

const GhmcModify = () => {
  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const {
    storeData,
    setStoreData,
    totalMasterData,
    setHeaderData,
    headerData,
    setRespModifyData,
  } = useContext(Context);

  const [steps, setSteps] = useState([]);
  const [activeStep, setActiveStep] = useState(0);
  const [selectedPlant, setSelectedPlant] = useState("");
  const [nextStepDetails, setNextStepDetails] = useState(null);
  const [immediateNextStep, setImmediateNextStep] = useState(null);
  const [immediateNextStepIndex, setImmediateNextStepIndex] = useState(-1);
  const [firstStep, setFirstStep] = useState(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailRecipients, setEmailRecipients] = useState([]);
  const [selectedEmails, setSelectedEmails] = useState([]);
  const [organizationType, setOrganizationType] = useState("");

  const [isViewingSpecificStep, setIsViewingSpecificStep] = useState(false);
  const [viewedStep, setViewedStep] = useState(null);
  const [viewedStepDetails, setViewedStepDetails] = useState(null);
  const [currentProcess, setCurrentProcess] = useState("");

  
    const [assignedUser, setAssignedUser] = useState(""); // assigned user by vineeth on 10032026

  const [loggedInUser, setLoggedInUser] = useState(null);

  // updated on 26-12-2025
  const [selectedProcessDetails, setSelectedProcessDetails] = useState(null);

  const [formData, setFormData] = useState({
    loc: "",
    applyDate: "",
    Comments: "",
    process: "",
    organisation: "",
    project_name: "",
    location: "",
    status: "",
    noOfTowers: "",
    TotalProjectArea: "",
    ProjectBuildArea: "",
    ProjectName: "",
    noOfFlats: "",
    KLD: "",
    OldAmount: "",
    TotalAmount: "",
    Size: "",
    Ghmc: "",
    BG_FromDate: "",
    BG_ToDate: "",
    BG_Number: "",
    CAR_FromDate: "",
    CAR_ToDate: "",
    CAR_Number: "",
    PDC_Date: "",
    PDC_Number: "",
    MortgageReleased: "",
  });

  const [feasibilityDocs, setFeasibilityDocs] = useState([]);
  const [AmountPaidDocs, setAmountPaidDocs] = useState([]);
  const [linkDocs, setLinkDocs] = useState([]);
  const [landDocs, setLandDocs] = useState([]);
  const [othDocs, setOthDocs] = useState([]);

  const [showFeasibilityModal, setShowFeasibilityModal] = useState(false);
  const [amountPaidDocModal, setAmountPaidDocModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);

  const [isFirstProcess, setIsFirstProcess] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [loc, setLoc] = useState([]);
  const [dialogConfig, setDialogConfig] = useState({
    title: "",
    message: "",
    confirmText: "OK",
    open: false,
  });
// ✅ PDF VALIDATION FUNCTION by vineeth on 19022026
        const [existingFilesSize, setExistingFilesSize] = useState(0);

  // Check if all steps completed
  const areAllStepsCompleted = () => {
    if (!steps.length || !storeData.length) return false;

    const completedSteps = storeData
      .filter((item) => item.UPDATED === "YES")
      .map((item) => item.PROCESS);

    return steps.every((step) => completedSteps.includes(step.PROCESS));
  };
  // Add this function after your other functions, before the return statement
  const getCurrentHeading = () => {
    // If we're viewing a completed step, show that with "Viewing" prefix
    if (selectedProcessDetails) {
      return `Viewing: ${selectedProcessDetails.PROCESS} (Completed)`;
    }

    // If we're viewing a specific step but not completed (just clicked on it)
    if (isViewingSpecificStep && viewedStep) {
      return `Current: ${viewedStep.PROCESS}`;
    }

    // Otherwise show the immediate next step
    if (immediateNextStep) {
      return immediateNextStep.PROCESS;
    }

    return "Select a Plant to begin";
  };
  // Check login
  useEffect(() => {
    if (!token) {
      navigate("/");
      return;
    }
    const userString = localStorage.getItem("user");
    if (userString) {
      try {
        const userObj = JSON.parse(userString);
        setLoggedInUser(userObj);
      } catch (error) {
        console.error("Error parsing user data:", error);
      }
    }
  }, [token, navigate]);

  useEffect(() => {
    setHeaderData(null);
  }, [setHeaderData]);
  useEffect(() => {
    // When the immediate next step changes, reset viewing states
    if (immediateNextStep && !isViewingSpecificStep) {
      setCurrentProcess(immediateNextStep.PROCESS);
      setSelectedProcessDetails(null);
    }
  }, [immediateNextStep, isViewingSpecificStep]);
  // Validate file type - PDF only
  const validateFileType = (file) => {
    const fileExtension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();
    const validExtensions = [".pdf"];
    const validMimeTypes = ["application/pdf"];

    const isValidExtension = validExtensions.includes(fileExtension);
    const isValidMimeType = !file.type || validMimeTypes.includes(file.type);

    return isValidExtension && isValidMimeType;
  };

  const validateDocuments = () => {
    let isValid = true;
    const newErrors = {};

    if (feasibilityDocs.length > 0) {
      const invalidFiles = feasibilityDocs.filter(
        (file) => !validateFileType(file)
      );
      if (invalidFiles.length > 0) {
        newErrors.feasibilityDocs = "Only PDF files are allowed";
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.applyDate) newErrors.applyDate = "Date is required";
    if (!formData.Comments) newErrors.Comments = "Please enter comments";

    if (!validateDocuments()) {
      return false;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const renderCompletionMessage = () => {
    return (
      <div className="position-relative text-center p-5 pt-20">
        {/* Back Button in top right corner */}
        <button
          onClick={() => {
            // Reset everything to show fresh form
            setSelectedPlant("");
            setHeaderData(null);
            setSelectedProcessDetails(null);
            setImmediateNextStep(null);
            setImmediateNextStepIndex(-1);
            setFormData({
              loc: "",
              applyDate: "",
              Comments: "",
              process: "",
              organisation: "",
              project_name: "",
              location: "",
              status: "",
              noOfTowers: "",
              TotalProjectArea: "",
              ProjectBuildArea: "",
              ProjectName: "",
              noOfFlats: "",
              KLD: "",
              OldAmount: "",
              TotalAmount: "",
              Size: "",
              Ghmc: "",
              MortgageReleased: "Yes",
            });
            setStoreData([]);
            setSteps([]);
          }}
          className="position-absolute top-0 end-0 btn btn-success mt-5 me-3"
        >
          <FaArrowLeft className="me-1" /> Back to Start
        </button>

        <FaCheckCircle size={80} className="text-success mb-4" />
        <h2 className="text-success mb-3 fw-bold">Congratulations! 🎉</h2>
        <h5 className="text-muted mb-4">All process steps have been completed successfully!</h5>
        <Alert variant="success" className="mx-auto" style={{ maxWidth: '600px' }}>
          <Alert.Heading>Project Completion Status</Alert.Heading>
          <p className="mb-2">
            All <strong>{steps.length}</strong> steps for <strong>{selectedPlant}</strong> have been completed.
          </p>
          <hr />
          <p className="mb-0">
            The project is now ready for the next phase or final approval.
          </p>
        </Alert>
      </div>
    );
  };

  const handleEmailSubmit = (e) => {
  e.preventDefault();
  
  // Check if NumberOfTowers is available
  if (!NumberOfTowers && immediateNextStepIndex === 0) {
    toast.error("Number of Towers information is not available. Please select a plant with valid data.");
    return;
  }
  
  if (selectedProcessDetails) {
    toast.info("Viewing completed step. No updates can be made.");
    return;
  }
  
  if (!validateForm()) {
    if (errors.feasibilityDocs) {
      toast.error("Please upload only PDF files");
    } else {
      toast.error("Please fill all required fields");
    }
    return;
  }

  setShowEmailModal(true);
};
  const handleEmailSelectionSubmit = async (emails) => {
    setSelectedEmails(emails);
    setShowEmailModal(false);
    setSubmitted(false);
    await handleConfirmSubmit(emails);
  };

  useEffect(() => {
    if (!selectedPlant || immediateNextStepIndex === -1) {
      setViewedStepDetails(null);
      return;
    }

    // 🔥 CLEAR OLD PROCESS DOCS
    setViewedStepDetails(null);
  }, [selectedPlant, immediateNextStepIndex]);

  // Reset form when plant changes
  useEffect(() => {
    if (selectedPlant) {
      setSubmitted(false);
      setIsViewingSpecificStep(false);
      setViewedStep(null);
      setViewedStepDetails(null);
      setCurrentProcess("");
      setSelectedProcessDetails(null); // FIX: clear history viewing state

      setFormData((prev) => ({
        ...prev,
        applyDate: "",
        Comments: "",
        noOfFlats: "",
        KLD: "",
        OldAmount: "",
        TotalAmount: "",
        Size: "",
        Ghmc: "",
      }));
      setActiveStep(null);

      setFeasibilityDocs([]);
      setAmountPaidDocs([]);
      setLinkDocs([]);
      setLandDocs([]);
      setOthDocs([]);
    }
  }, [selectedPlant]);

  //   useEffect(() => {
  //     setIsFirstProcess(immediateNextStepIndex === 0);
  //   }, [immediateNextStepIndex]);

  // Fetch plants
  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/GHMC-plants`)
      .then((res) => {
        setLoc(res.data);
      })
      .catch((err) => console.error("Error fetching locations:", err));
  }, []);

  // Fetch processes (single effect, removed duplicate)
  useEffect(() => {
    if (!selectedPlant) return;

    axios
      .get(`${API_BASE_URL}/GHMC-process`, {
        params: { plant: selectedPlant },
      })
      .then((res) => {
        setSteps(res.data || []);
        if (res.data && res.data.length > 0) setActiveStep(0);
      })
      .catch((err) => console.error("Error fetching processes:", err));
  }, [selectedPlant]);

  // Compute next step
  useEffect(() => {
    if (steps.length > 0 && Array.isArray(storeData)) {
      const completed = storeData
        .filter((i) => i.UPDATED === "YES")
        .map((i) => i.PROCESS);
      const next = steps.find((s) => !completed.includes(s.PROCESS));
      if (next) {
        setImmediateNextStep(next);
        setImmediateNextStepIndex(steps.indexOf(next));
        if (selectedPlant && next) {
          handleStepClick(next, selectedPlant);
        }
      } else {
        setImmediateNextStep(null);
        setImmediateNextStepIndex(-1);
        setViewedStep(null);
        setViewedStepDetails(null);
        setIsViewingSpecificStep(false);
      }
    } else {
      setImmediateNextStep(null);
      setImmediateNextStepIndex(-1);
      setViewedStep(null);
      setViewedStepDetails(null);
      setIsViewingSpecificStep(false);
    }
  }, [steps, storeData, selectedPlant]);

  useEffect(() => {
    let isMounted = true;

    if (selectedPlant) {
      // Clear history-viewing states so form focuses on the NEW active step process
      setNextStepDetails(null);
      setViewedStepDetails(null);

      axios
        .get(`${API_BASE_URL}/GHMC-data?plant=${selectedPlant}`)
        .then((res) => {
          if (!isMounted) return;
          const data = res.data || [];
          // const fetchedData = res.data;
          setStoreData(data);
          // --- ADD THIS LOGIC START --- by vineeth on 10032026
            if (data && data.length > 0) {
              // Find a record that contains the assigned user
              const recordWithUser = data.find(item => item.ASSIGNED_USR);
              const user = recordWithUser ? recordWithUser.ASSIGNED_USR : "—";
              // 1. Set your new local state by vineeth on 10032026
              setAssignedUser(user);
              // Update the header data so it shows in the ProjectInfoHeader
              setHeaderData(prev => ({
                ...prev,
                ASSIGNED_USR: user
              }));
            }
          // --- ADD THIS LOGIC END ---   by vineeth on 10032026
          // ✅ ADD THIS: Capture Total Size from Backend by vineeth on 19022026
          // if (fetchedData && fetchedData.length > 0) {
          //    // Assuming the first record contains the cumulative size calculated by backend
          //    setExistingFilesSize(fetchedData[0].TOTAL_SIZE || 0);
          // } else {
          //    setExistingFilesSize(0);
          // }
          if (data.length > 0) {
            const firstStep = data[0];
            if (firstStep.Organization) {
              setOrganizationType(firstStep.Organization);
            }
          }
        })
        .catch((err) => console.error("Error fetching process history:", err));
    }

    return () => {
      isMounted = false;
    };
  }, [selectedPlant]);

  // Parse JSON arrays safely
  function parseJsonArraySafe(value) {
    if (!value) return [];
    try {
      if (Array.isArray(value)) return value;
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      if (typeof value === "string")
        return value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      return [];
    }
  }

  const combineAndParseDocArrays = (data, namesKey, pathsKey) => {
    const names = parseJsonArraySafe(data[namesKey]);
    const paths = parseJsonArraySafe(data[pathsKey]);
    const combined = [];
    const minLength = Math.min(names.length, paths.length);
    for (let i = 0; i < minLength; i++) {
      if (names[i] && paths[i]) {
        combined.push({ name: names[i], path: paths[i] });
      }
    }
    return combined;
  };

  // GhmcModify.js lo ee Effect ni update cheyyi
  useEffect(() => {
    if (!selectedPlant) {
      setNextStepDetails(null);
      return;
    }

    // Plant change avvagane ventane documents and date state ni clear cheyali
    setNextStepDetails(null);
    setViewedStepDetails(null);
    setFeasibilityDocs([]); // Clear current uploads

    const fetchStepData = async () => {
      try {
        const nextStepName = steps[immediateNextStepIndex]?.PROCESS;
        if (!nextStepName) return;

        const res = await axios.get(
          `${API_BASE_URL}/GHMC-step-details/${encodeURIComponent(
            selectedPlant
          )}/${encodeURIComponent(nextStepName)}`
        );

        // Ikada check cheyyali: user inka ade plant meeda unnada?
        if (res.data) {
          const data = res.data;
          const parsed = {
            ...data,
            tower_docs: combineAndParseDocArrays(
              data,
              "tower_doc_name",
              "tower_doc_path"
            ),
            feas_docs: combineAndParseDocArrays(
              data,
              "feas_doc_name",
              "feas_doc_path"
            ),
            amount_docs: combineAndParseDocArrays(
              data,
              "amount_doc_name",
              "amount_doc_path"
            ),
          };
          setNextStepDetails(parsed);
        }
      } catch (err) {
        console.error("Error:", err);
      }
    };

    fetchStepData();
  }, [selectedPlant, immediateNextStepIndex]); // Steps and immediateNextStepIndex change ni batti run avvali

  // Update form data from nextStepDetails (guarded by plant)
  useEffect(() => {
    if (!selectedPlant) return;

    if (nextStepDetails) {
      if (
        !submitted ||
        (immediateNextStep &&
          nextStepDetails.PROCESS === immediateNextStep.PROCESS)
      ) {
        // ✅ SET SIZE FOR THIS STEP ONLY
      // Since this is the "Immediate Next Step", details.TOTAL_SIZE 
      // will be 0 (if new) or whatever has been partially uploaded for THIS step.
      console.log(`Setting size for current step (${nextStepDetails.PROCESS}):`, nextStepDetails.TOTAL_SIZE);
      setExistingFilesSize(Number(nextStepDetails.TOTAL_SIZE) || 0); 
        setFormData((prev) => ({
          ...prev,
          applyDate: nextStepDetails.applyDate || "",
          Comments: "",
        }));
      }
    } else {
      if (!submitted) {
        setFormData((prev) => ({
          ...prev,
          applyDate: "",
          Comments: "",
        }));
      }
    }
  }, [selectedPlant, nextStepDetails, submitted, immediateNextStep]);

 const handleChange = async (e) => {
  const { name, value } = e.target;

  if (name === "loc") {
    // 1. IMMEDIATELY CLEAR ALL STATE to prevent old data flicker
    setSelectedPlant(value);
    setAssignedUser(""); // 👈 Add this line to clear previous user  by vineeth on 10032026
      setExistingFilesSize(0); // ✅ ADD THIS by vineeth on 19022026
    setStoreData([]);
    setSteps([]);
    setHeaderData(null);
    setNextStepDetails(null);

    // Clear viewedStepDetails with a timestamp to force remount
    setViewedStepDetails(prev => prev ? { ...prev, timestamp: Date.now(), _cleared: true } : null);

    setSelectedProcessDetails(null);
    setSubmitted(false);
    setIsViewingSpecificStep(false);
    setNextStepDetails(null);
    setImmediateNextStepIndex(-1);
    setCurrentProcess(""); // ✅ Clear currentProcess
    setViewedStep(null); // ✅ Clear viewedStep

    // Clear All Documents
    setFeasibilityDocs([]);

    // 2. DEFINE A CLEAN EMPTY STATE
    const emptyFormData = {
      loc: value,
      applyDate: "",
      Comments: "", // 🔥 CRITICAL: Clear comments
      organisation: "",
      project_name: "",
      location: "",
      status: "",
      noOfTowers: "", // This will be set from master data below
      TotalProjectArea: "",
      ProjectBuildArea: "",
      ProjectName: "",
      noOfFlats: "",
      KLD: "",
      OldAmount: "",
      TotalAmount: "",
      Size: "",
      Ghmc: "",

      BG_FromDate: "",
      BG_ToDate: "",
      BG_Number: "",
      CAR_FromDate: "",
      CAR_ToDate: "",
      CAR_Number: "",
      PDC_Date: "",
      PDC_Number: "",
      MortgageReleased: "Yes",
    };

    setFormData(emptyFormData);

    if (!value) return;

    // 3. FETCH NEW MASTER DATA Organization
    try {
      const res = await getMasterByLoc(value);
      if (res) {
        setHeaderData(res);
        // 🔥 ADD THIS LOG HERE:
  console.log("DEBUG: Full Master Data Response for", value, ":", res);
        //  const org = res.Organization || ""; // Use Capital 'O' as per your JSON
        //   setOrganizationType(org);

        const orgFromMaster = res.Organization || res.ORGANIZATION || "";
    
        // 2. Only update the heading if we actually found a value
        if (orgFromMaster) {
            setOrganizationType(orgFromMaster);
        } else {
            // If Master is empty, maybe try to extract the prefix from COMPANY_CODE?
            // Or just leave it as is so the History useEffect can try to fill it.
            console.warn("Organization missing in Master Data for this plant");
        }
        setFormData((prev) => ({
          ...emptyFormData,
          // organisation: org,
          organisation: orgFromMaster || organizationType,
          noOfTowers: res.NUMBER_OF_TOWERS || "", // 🔥 Set from master data
          TotalProjectArea: res.TOTAL_PROJECT_AREA || "",
          ProjectBuildArea: res.PROJECT_BUILD_AREA || "",
          ProjectName: res.PROJECT_NAME || "",
          location: res.LOCATION || "",
          status: res.STATUS || "",
          noOfFlats: res.NUMBER_OF_FLATS || "",
        }));
      }
    } catch (err) {
      console.error("Error fetching master data:", err);
    }
  }
  // ... rest of your calculations for noOfFlats / OldAmount
  else if (name === "noOfFlats") {
    const nocs = value ? Math.ceil(Number(value) / 2) : "";
    setFormData((prev) => ({ ...prev, noOfFlats: value, KLD: nocs }));
  } else {
    setFormData((prev) => ({ ...prev, [name]: value }));
  }
};

  // updated on 26-12-2025
  const handleViewNextStep = () => {
    setSelectedProcessDetails(null);
    setIsViewingSpecificStep(false);
    setViewedStep(null);
    setViewedStepDetails(null);
    setSubmitted(false);
    setCurrentProcess("");
  };

  console.log("selectedProcessDetails", selectedProcessDetails);
  useEffect(() => {
    if (selectedProcessDetails) {
      setFormData((prevFormData) => ({
        ...prevFormData,
        applyDate: selectedProcessDetails.applyDate,
        //   comments: selectedProcessDetails.COMMENTS || "",
        //  Comments: "", 
      }));

      setFirstStep(selectedProcessDetails);
    }
  }, [selectedProcessDetails]);

  const handleConfirmSubmit = async (emails) => {
  setIsSubmitting(true);

  const currentUserName = loggedInUser?.username;
  // Get the assigned user from the header context  by vineeth on 10032026
  //const assignedUser = headerData?.ASSIGNED_USR || ""; 
  const payload = new FormData();

  // NEW: Add Fee Paid Additional Details to the payload
  payload.append("BG_FromDate", formData.BG_FromDate || "");
  payload.append("BG_ToDate", formData.BG_ToDate || "");
  payload.append("BG_Number", formData.BG_Number || "");
  payload.append("CAR_FromDate", formData.CAR_FromDate || "");
  payload.append("CAR_ToDate", formData.CAR_ToDate || "");
  payload.append("CAR_Number", formData.CAR_Number || "");
  payload.append("PDC_Date", formData.PDC_Date || "");
  payload.append("PDC_Number", formData.PDC_Number || "");
  payload.append("MortgageReleased", formData.MortgageReleased || "");

  payload.append("Organization", formData.organisation || "");
  payload.append("project_name", formData.project_name || "");
  payload.append("location", formData.location || "");
  payload.append("status", formData.status || "");
  // --- ADD THIS LINE ---  by vineeth on 10032026
  payload.append("assignedUser", assignedUser); 

  // Process Specific Info
  payload.append("loc", formData.loc);
  payload.append("applyDate", formData.applyDate);
  payload.append("process", immediateNextStep?.PROCESS || "");
  payload.append("Comments", formData.Comments || "");
  payload.append("GHMC", formData.Ghmc || "");
  payload.append("OldAmount", formData.OldAmount || "");
  payload.append("Size_Of_Connection", formData.Size || "");
  payload.append("noOfFlats", formData.noOfFlats || "");
  payload.append("totalProjectArea", formData.TotalProjectArea || "");
  payload.append("projectBuildArea", formData.ProjectBuildArea || "");
  
  // 🔥 IMPORTANT CHANGE: Use NumberOfTowers from storeData instead of formData
  payload.append("noOfTowers", NumberOfTowers || ""); // Changed from formData.noOfTowers
  
  payload.append("TotalAmount", formData.TotalAmount || "");
  payload.append("username", currentUserName || "");

  emails.forEach((email, i) => {
    payload.append(`emails[${i}]`, email);
  });

  // feasibilityDocs.forEach((file) => {
  //   payload.append("feas_doc_name[]", file);
  // });

  feasibilityDocs.forEach((file) => {
  payload.append("feas_doc_name[]", file);
});

AmountPaidDocs.forEach((file) => {
  payload.append("amount_doc_name[]", file);
});

  console.log("--- START PAYLOAD LOG ---");
  console.log("Number of Towers being sent:", NumberOfTowers); // Debug log
  for (let pair of payload.entries()) {
    console.log(`${pair[0]}:`, pair[1]);
  }
  console.log("--- END PAYLOAD LOG ---");

  try {
    const existingRecord = storeData?.find(
      (item) =>
        item.PROCESS?.trim().toLowerCase() ===
        immediateNextStep?.PROCESS?.trim().toLowerCase() &&
        item.loc?.trim().toLowerCase() === formData.loc?.trim().toLowerCase()
    );

    let apiUrl = `${API_BASE_URL}/GHMC-submit`;
    if (existingRecord) {
      apiUrl = `${API_BASE_URL}/GHMC-modify`;
    }

    const res = await axios.post(apiUrl, payload, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    // 🔥 SUCCESS: Show confirmation and reset EVERYTHING
    await Swal.fire({
      icon: "success",
      title: "Submitted!",
      text: "Your data has been saved successfully.",
      timer: 1500,
      showConfirmButton: false,
    });

    // 🔥 CRITICAL: Clear ALL state to prevent old data from appearing
    // 1. Clear the selected plant
    const currentPlant = formData.loc; // Save current plant before clearing
    setSelectedPlant(""); // This triggers the reset effects

      // ✅ ADD THIS: Reset File Size by vineeth on 19022026
      setExistingFilesSize(0); 

    // 2. Clear all related states
    setStoreData([]);
    setSteps([]);
    setHeaderData(null);
    setNextStepDetails(null);
    setViewedStepDetails(null);
    setSelectedProcessDetails(null);
    setSubmitted(false);
    setIsViewingSpecificStep(false);
    setImmediateNextStep(null);
    setImmediateNextStepIndex(-1);
    setCurrentProcess("");
    setViewedStep(null);

    // 3. Clear all documents
    setFeasibilityDocs([]);
    setAmountPaidDocs([]);
    setLinkDocs([]);
    setLandDocs([]);
    setOthDocs([]);

    // 4. Reset form data completely
    setFormData({
      loc: "",
      applyDate: "",
      Comments: "", 
      process: "",
      organisation: "",
      project_name: "",
      location: "",
      status: "",
      noOfTowers: "",
      TotalProjectArea: "",
      ProjectBuildArea: "",
      ProjectName: "",
      noOfFlats: "",
      KLD: "",
      OldAmount: "",
      TotalAmount: "",
      Size: "",
      Ghmc: "",
      BG_FromDate: "",
      BG_ToDate: "",
      BG_Number: "",
      CAR_FromDate: "",
      CAR_ToDate: "",
      CAR_Number: "",
      PDC_Date: "",
      PDC_Number: "",
      MortgageReleased: "Yes",
    });

    // 5. Update context if necessary
    if (setRespModifyData) {
      setRespModifyData(res?.data?.data);
    }

    // 🔥 OPTIONAL: Automatically re-select the same plant for convenience
    // If you want the user to stay on the same plant, uncomment this:
    // setTimeout(() => {
    //   if (currentPlant) {
    //     setSelectedPlant(currentPlant);
    //   }
    // }, 100);

  } catch (err) {
    console.error("Submission failed:", err);
    setDialogConfig({
      title: "Error",
      message:
        "Submission failed. Please check your connection and try again.",
      confirmText: "OK",
      open: true,
    });
  } finally {
    setIsSubmitting(false);
    setConfirmOpen(false);
  }
};
  const isProcessCompleted = (processName) => {
    return storeData?.some(
      (item) => item.PROCESS === processName && item.UPDATED === "YES"
    );
  };

  // Handle step click for viewing
  const handleStepClick = async (step, plant) => {
    if (!plant) return;

    // 1. CLEAR NEW UPLOADS to prevent cross-step contamination
    setFeasibilityDocs([]);
    setAmountPaidDocs([]);
    // Clear old data first
    setViewedStepDetails(null);
    setSelectedProcessDetails(null);
    setSubmitted(false);

    setViewedStep(step);
    setCurrentProcess(step.PROCESS);
    setIsViewingSpecificStep(true);

    try {
      const storedCompletedStep = storeData.find(
        (item) => item.PROCESS === step.PROCESS && item.UPDATED === "YES"
      );

      let dataToParse;

     if (storedCompletedStep) {
  // This is a COMPLETED step
  dataToParse = storedCompletedStep;
  setSubmitted(true);
  setSelectedProcessDetails(storedCompletedStep); // ✅ Mark as viewing completed step

  // ✅ FIX: LOAD COMMENTS FROM COMPLETED STEP
  setFormData((prev) => ({
    ...prev,
     // Add this line to map the "HMDA" value from your shared JSON
    organisation: storedCompletedStep.Organization || organizationType || "", 
    applyDate: storedCompletedStep.applyDate || "",
    Comments: storedCompletedStep.Comments || storedCompletedStep.COMMENTS || "",
    noOfFlats:
      storedCompletedStep.noOfFlats ||
      storedCompletedStep.NUMBER_OF_FLATS ||
      "",
    // KLD:
    //   storedCompletedStep.KLD || storedCompletedStep.feas_doc_name || "",
    KLD: storedCompletedStep.KLD || "", // Don't map docs to KLD
    OldAmount:
      storedCompletedStep.OldAmount ||
      storedCompletedStep.OLD_AMOUNT ||
      "",
    TotalAmount:
      storedCompletedStep.TotalAmount ||
      storedCompletedStep.TOTAL_AMOUNT ||
      "",
    Size:
      storedCompletedStep.Size ||
      storedCompletedStep.SIZE_OF_CONNECTION ||
      "",
    Ghmc: storedCompletedStep.Ghmc || storedCompletedStep.GHMC || "",
    // 🔥 DON'T set noOfTowers from storedCompletedStep - keep it from master data
    // noOfTowers: storedCompletedStep.noOfTowers || "", // Remove this line

    // NEW: Mapping for Additional Details
    BG_FromDate: storedCompletedStep.BG_FromDate || "",
    BG_ToDate: storedCompletedStep.BG_ToDate || "",
    BG_Number: storedCompletedStep.BG_Number || "",
    CAR_FromDate: storedCompletedStep.CAR_FromDate || "",
    CAR_ToDate: storedCompletedStep.CAR_ToDate || "",
    CAR_Number: storedCompletedStep.CAR_Number || "",
    PDC_Date: storedCompletedStep.PDC_Date || "",
    PDC_Number: storedCompletedStep.PDC_Number || "",
    MortgageReleased: storedCompletedStep.MortgageReleased || "Yes",
  }));
} else {
  // This is the CURRENT pending step
  const res = await axios.get(
    `${API_BASE_URL}/GHMC-step-details/${encodeURIComponent(
      plant
    )}/${encodeURIComponent(step.PROCESS)}`
  );

  if (plant !== selectedPlant) return;

  dataToParse = res.data || {};
  setSelectedProcessDetails(null); // ✅ Clear completed step flag
  setSubmitted(false);

  // For incomplete steps, keep comments empty
  setFormData((prev) => ({
    ...prev,
    // Add this line here too
    organisation: dataToParse.Organization || organizationType || "",
    applyDate: dataToParse.applyDate || "",
    Comments: "", 
    noOfFlats: dataToParse.noOfFlats || dataToParse.NUMBER_OF_FLATS || "",
    KLD: dataToParse.KLD || dataToParse.feas_doc_name || "",
    OldAmount: dataToParse.OldAmount || dataToParse.OLD_AMOUNT || "",
    TotalAmount:
      dataToParse.TotalAmount || dataToParse.TOTAL_AMOUNT || "",
    Size: dataToParse.Size || dataToParse.SIZE_OF_CONNECTION || "",
    Ghmc: dataToParse.Ghmc || dataToParse.GHMC || "",
    // 🔥 DON'T set noOfTowers from dataToParse - keep it from master data
    // noOfTowers: dataToParse.noOfTowers || "", // Remove this line

    BG_FromDate: dataToParse.BG_FromDate || "",
    BG_ToDate: dataToParse.BG_ToDate || "",
    BG_Number: dataToParse.BG_Number || "",
    CAR_FromDate: dataToParse.CAR_FromDate || "",
    CAR_ToDate: dataToParse.CAR_ToDate || "",
    CAR_Number: dataToParse.CAR_Number || "",
    PDC_Date: dataToParse.PDC_Date || "",
    PDC_Number: dataToParse.PDC_Number || "",
    MortgageReleased: dataToParse.MortgageReleased || "Yes",
  }));

      }

      const parsed = {
        ...dataToParse,
        tower_docs: combineAndParseDocArrays(
          dataToParse,
          "tower_doc_name",
          "tower_doc_path"
        ),
        feas_docs: combineAndParseDocArrays(
          dataToParse,
          "feas_doc_name",
          "feas_doc_path"
        ),
        amount_docs: combineAndParseDocArrays(
          dataToParse,
          "amount_doc_name",
          "amount_doc_path"
        ),
      };

      setViewedStepDetails(parsed); 
    } catch (err) {
      console.error("Error fetching step details:", err);
      setViewedStepDetails(null);
      setSelectedProcessDetails(null);
      setFormData((prev) => ({
        ...prev,
        applyDate: "",
        Comments: "",
        noOfFlats: "",
        KLD: "",
        OldAmount: "",
        TotalAmount: "",
        Size: "",
        Ghmc: "",
        BG_FromDate: "",
        BG_ToDate: "",
        BG_Number: "",
        CAR_FromDate: "",
        CAR_ToDate: "",
        CAR_Number: "",
        PDC_Date: "",
        PDC_Number: "",
        MortgageReleased: "Yes",
      }));
    }
  };
  const NumberOfTowers = storeData?.[0]?.noOfTowers;
console.log('Organization',organizationType);
  return (
    <>
      <ProjectInfoHeader data={headerData} />
      <Row className="align-items-stretch">
        {/* Left Sidebar */}
        <Col md={3} className="d-flex">
          <div className="border rounded p-3 bg-light flex-fill">
            <span className="fw-bold m-3">
              {organizationType
                ? `${organizationType} Process Steps`
                : "Process Steps"}
            </span>
            <Nav variant="pills" className="flex-column m-3">
              {steps.map((step, idx) => {
                let variant = "secondary";
                let clickable = false;
                let statusIcon = "⏸️";

                const isCompleted = storeData.some(
                  (item) =>
                    item.PROCESS?.toLowerCase().trim() ===
                    step.PROCESS?.toLowerCase().trim() &&
                    item.UPDATED === "YES"
                );

                if (isCompleted) {
                  variant = "success";
                  clickable = true;
                  statusIcon = "✅";
                } else if (idx === immediateNextStepIndex) {
                  variant = "warning";
                  clickable = true;
                  statusIcon = "⚠️";
                }

                return (
                  <Nav.Item key={idx} className="mb-2">
                    <Nav.Link
                      eventKey={idx}
                      disabled={!clickable}
                      className={`text-dark border border-${variant} bg-${variant} bg-opacity-25 rounded d-flex align-items-center gap-2`}
                      style={{ cursor: clickable ? "pointer" : "not-allowed" }}
                    >
                      {statusIcon}
                      <span
                        onClick={(e) => {
                          if (isCompleted) {
                            e.stopPropagation();
                            handleStepClick(step, selectedPlant);
                          }
                        }}
                        style={{
                          cursor: isCompleted ? "pointer" : "default",
                          textDecoration: isCompleted ? "underline" : "none",
                        }}
                      >
                        {step.PROCESS}
                      </span>
                    </Nav.Link>
                  </Nav.Item>
                );
              })}
            </Nav>
          </div>
        </Col>

        {/* Center Form */}
        <Col
          md={6}
          className="d-flex flex-column"
          style={{ height: "400px", overflowY: "auto" }}
        >
          {areAllStepsCompleted() && !isViewingSpecificStep ? (
            <div
              className="p-3 border rounded bg-light d-flex align-items-center justify-content-center"
              style={{ minHeight: "400px" }}
            >
              {renderCompletionMessage()}
            </div>
          ) : (
            <Form
              key={selectedPlant ? `form-${selectedPlant}` : "form-empty"} 
              className="p-3 border rounded bg-light"
            >
              {selectedProcessDetails ? (
                <div className="mb-3">
                  <h6 className="mb-2 text-info fw-bold">
                    Viewing: {selectedProcessDetails.PROCESS} (Completed)
                    {NumberOfTowers && (
                      <>
                        {" | "}
                        Towers Count:{" "}
                        <span className="text-dark">{NumberOfTowers}</span>
                      </>
                    )}
                  </h6>

                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={handleViewNextStep}
                    disabled={!immediateNextStep}
                  >
                    View Next Step
                  </Button>
                </div>
              ) : (
                <h4 className="mb-3 text-warning fw-bold">
                  {getCurrentHeading()}
                  {NumberOfTowers && (
                    <>
                      {" | "}
                      Towers Count:{" "}
                      <span className="text-dark">{NumberOfTowers}</span>
                    </>
                  )}
                </h4>
              )}

              <Row className="mb-2">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Plant</Form.Label>
                    <Form.Select
                      name="loc"
                      value={formData.loc || ""}
                      onChange={handleChange}
                      isInvalid={!!errors.loc}
                    >
                      <option value="">Select Plant</option>
                      {loc.map((ele, index) => (
                        <option key={index} value={ele.loc}>
                          {ele.loc}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      {errors.loc}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      {(currentProcess === "Fee Paid Details" ||
                        immediateNextStep?.PROCESS === "Fee Paid Details" ||
                        viewedStep?.PROCESS === "Fee Paid Details" ||
                        selectedProcessDetails?.PROCESS === "Fee Paid Details")
                        ? "Fee Paid Date"
                        : "Apply Date"}
                    </Form.Label>
                    <Form.Control
                      type="date"
                      name="applyDate"
                      max={new Date().toISOString().split("T")[0]}
                      value={formData.applyDate || ""}
                      onChange={handleChange}
                      isInvalid={!!errors.applyDate}
                      disabled={
                        !formData.loc ||
                        (nextStepDetails && nextStepDetails.applyDate) ||
                        !!selectedProcessDetails
                      }
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.applyDate}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
              </Row>

              {/* Inside your <Form> tag */}
              {/* {(currentProcess === "Fee Paid Details" ||
                immediateNextStep?.PROCESS === "Fee Paid Details") && (
                <FeePaidAdditionalDetails
                  formData={formData}
                  handleChange={handleChange}
                  errors={errors}
                  isDisabled={!!selectedProcessDetails}
                />
              )} */}
              {(isViewingSpecificStep
                ? viewedStep?.PROCESS === "Fee Paid Details"
                : immediateNextStep?.PROCESS === "Fee Paid Details"
              ) && (
                  <FeePaidAdditionalDetails
                    formData={formData}
                    handleChange={handleChange}
                    errors={errors}
                    isDisabled={!!selectedProcessDetails}  
                    disableMortgageOnly={false}           
                  />
                )}

              <Row className="mb-2">
                {/* <Col md={6}>
                  <Form.Label>Upload Document</Form.Label>
                  <button
                    type="button"
                    className="btn btn-outline-secondary form-control"
                    onClick={() => setShowFeasibilityModal(true)}
                    disabled={!!selectedProcessDetails}
                  >
                    <FaUpload className="me-2" /> Upload Document
                    <span className="ms-2 text-muted">
                      {feasibilityDocs.length > 0 &&
                        `(${feasibilityDocs.length} selected)`}
                    </span>
                  </button>
                  {errors.feasibilityDocs && (
                    <p className="error-text text-danger mt-1 mb-0">
                      {errors.feasibilityDocs}
                    </p>
                  )}
                </Col> */}

                <Col md={6}>
                  <Form.Label>Upload Document</Form.Label>
                  <button
                    type="button"
                    className="btn btn-outline-secondary form-control"
                    onClick={() => setAmountPaidDocModal(true)} // ✅ FIXED: Opens Amount Paid Modal
                    disabled={!!selectedProcessDetails}
                  >
                    <FaUpload className="me-2" /> Upload Document
                    <span className="ms-2 text-muted">
                      {AmountPaidDocs.length > 0 && `(${AmountPaidDocs.length} selected)`}
                    </span>
                  </button>
                  {errors.AmountPaidDocs && (
                    <p className="error-text text-danger mt-1 mb-0">
                      {errors.AmountPaidDocs}
                    </p>
                  )}
                </Col>

                <Col md={6}>
                  <Form.Group controlId="formComments">
                    <Form.Label>Comments</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      name="Comments"
                      value={formData.Comments || ""}
                      onChange={handleChange}
                      disabled={
                        !formData.loc ||
                        isProcessCompleted(viewedStep?.PROCESS) ||
                        !!selectedProcessDetails
                      }
                      readOnly={!!selectedProcessDetails} 
                      placeholder={selectedProcessDetails ? "Viewing existing comments..." : "Enter comments..."}
                    />
                    {errors.Comments && (
                      <p className="error-text text-danger">{errors.Comments}</p>
                    )}
                  </Form.Group>
                </Col>
              </Row>

              {/* <Row className="mb-3">
                {immediateNextStepIndex === 0 && (
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label> Number of Towers </Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={1}
                        name="noOfTowers"
                        value={formData.noOfTowers || ""}
                        onChange={handleChange}
                        disabled={
                          !formData.loc ||
                          isProcessCompleted(viewedStep?.PROCESS) ||
                          !!selectedProcessDetails
                        }
                      />
                    </Form.Group>
                  </Col>
                )}
              </Row> */}

              <div className="d-grid">
                {areAllStepsCompleted() && isViewingSpecificStep && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => setIsViewingSpecificStep(false)}
                    className="w-100 fw-semibold mb-2"
                  >
                    ← Back to Completion Message
                  </Button>
                )}

                <Button
                  variant={submitted ? "success" : "primary"}
                  size="md"
                  onClick={handleEmailSubmit}
                  className="w-100 fw-semibold"
                  disabled={!formData.loc || isSubmitting || submitted}
                >
                  {isSubmitting
                    ? "Submitting..."
                    : submitted
                      ? "Submitted"
                      : "Submit"}
                </Button>
              </div>
            </Form>
          )}
        </Col>

        {/* Right Section: Previous Docs */}
        <Col md={3} className="d-flex">
          <div className="border rounded p-3 bg-white flex-fill w-50">
            {/* {selectedPlant && viewedStepDetails ? (
  <PreviousGhmcDocs
    key={`docs-${selectedPlant}-${viewedStepDetails?.PROCESS}`}
    docsData={viewedStepDetails}
    loc={selectedPlant}
    process={viewedStepDetails?.PROCESS}
    type={selectedProcessDetails ? "view" : "modify"}
  />
) : (
  <div className="p-5 text-center bg-light border rounded">
     <p className="text-muted">Loading documents for {selectedPlant}...</p>
  </div>
)}    */}
            <PreviousGhmcDocs
              key={`${selectedPlant}-${viewedStepDetails?.PROCESS || 'empty'}-${viewedStepDetails?.timestamp || Date.now()}`} // Add timestamp
              docsData={viewedStepDetails}
              loc={selectedPlant}
              process={viewedStepDetails?.PROCESS}
              type={selectedProcessDetails ? "view" : "modify"}
            />
          </div>
        </Col>
      </Row>

      <ReusableDialog
        open={dialogConfig.open}
        title={dialogConfig.title}
        message={dialogConfig.message}
        onClose={() => setDialogConfig({ ...dialogConfig, open: false })}
        onConfirm={() => setDialogConfig({ ...dialogConfig, open: false })}
        confirmText={dialogConfig.confirmText}
      />

      <EmailSelectionModal
        show={showEmailModal}
        onHide={() => setShowEmailModal(false)}
        onSubmit={handleEmailSelectionSubmit}
        processName={immediateNextStep?.PROCESS}
        plantName={formData.loc}
        applyDate={formData.applyDate}
        comments={formData.Comments}
      />

      <WaterDocUploadModal
        show={showFeasibilityModal}
        onClose={() => setShowFeasibilityModal(false)}
        linkDocs={feasibilityDocs}
        setLinkDocs={setFeasibilityDocs}
        // title="Upload Feasibility Certificate"
        showLandDocs={false}
        showOthDocs={false}
        validateFileType={validateFileType}
        // ✅ ADD THESE PROPS by vineeth on 19022026
        existingFilesSize={existingFilesSize}
        maxTotalSize={1 * 1024 * 1024} // 1MB Total Limit
      />

      <WaterDocUploadModal
        show={amountPaidDocModal}
        onClose={() => setAmountPaidDocModal(false)}
        linkDocs={AmountPaidDocs}
        setLinkDocs={setAmountPaidDocs}
        // title="Upload Paid Document Certificate"
        showLandDocs={false}
        showOthDocs={false}
        validateFileType={validateFileType}
        // ✅ ADD THESE PROPS by vineeth on 19022026
        existingFilesSize={existingFilesSize}
        maxTotalSize={1 * 1024 * 1024} // 1MB Total Limit
      />

      <WaterDocUploadModal
        show={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        linkDocs={linkDocs}
        setLinkDocs={setLinkDocs}
        landDocs={landDocs}
        setLandDocs={setLandDocs}
        othDocs={othDocs}
        setOthDocs={setOthDocs}
        validateFileType={validateFileType}
        // ✅ ADD THESE PROPS by vineeth on 19022026
        existingFilesSize={existingFilesSize}
        maxTotalSize={1 * 1024 * 1024} // 1MB Total Limit
      />
    </>
  );
};

export default GhmcModify;
