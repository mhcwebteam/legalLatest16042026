import React, { useState, useEffect, useRef } from "react";
import { API_BASE_URL } from "../config/Config";

const Report = () => {
  const [plants, setPlants] = useState([]);
  const [reportData, setReportData] = useState({});
  const [processSteps, setProcessSteps] = useState({});
  const [applicationCreatedDates, setApplicationCreatedDates] = useState({});
  const [activeAmendments, setActiveAmendments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm1, setSearchTerm1] = useState("");
  const [searchTerm2, setSearchTerm2] = useState("");
  const [searchTerm3, setSearchTerm3] = useState("");
  const [showSearch1, setShowSearch1] = useState(false);
  const [showSearch2, setShowSearch2] = useState(false);
  const [showSearch3, setShowSearch3] = useState(false);
  const searchRef1 = useRef(null);
  const searchRef2 = useRef(null);
  const searchRef3 = useRef(null);

  // ✅ NEW: User Wise Process Details states
  const [pcbEmailData, setPcbEmailData] = useState([]);
  const [assignedUsersList, setAssignedUsersList] = useState([]);
  const [selectedAssignedUser, setSelectedAssignedUser] = useState("");
  const [userWisePlants, setUserWisePlants] = useState([]);
  const [searchTerm4, setSearchTerm4] = useState("");
  const [showSearch4, setShowSearch4] = useState(false);
  const [rawStatusData, setRawStatusData] = useState({});
  const searchRef4 = useRef(null);

  const processToRawKey = {
    "Pollution Control Board": "pcb_raw",
    "Airport Authority": "airport_raw",
    Fire: "fire_raw",
    "HMDA/GHMC": "ghmc_raw",
    Water: "water_raw",
    RERA: "rera_raw",
  };

  // Process colors for headers only
  const processColors = {
    "Pollution Control Board": {
      gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      textColor: "white",
    },
    "Airport Authority": {
      gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
      textColor: "white",
    },
    Fire: {
      gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
      textColor: "white",
    },
    "HMDA/GHMC": {
      gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
      textColor: "white",
    },
    Water: {
      gradient: "linear-gradient(135deg, #6dd5ed 0%, #2193b0 100%)",
      textColor: "white",
    },
    RERA: {
      gradient: "linear-gradient(135deg, #ff9a9e 0%, #fad0c4 100%)",
      textColor: "white",
    },
  };

  const processes = [
    "Pollution Control Board",
    "Airport Authority",
    "Fire",
    "HMDA/GHMC",
    "Water",
    "RERA",
  ];

  const processToDataKey = {
    "Pollution Control Board": "pcb_store",
    "Airport Authority": "airport_store",
    "HMDA/GHMC": "ghmc_store",
    Fire: "fire_store",
    Water: "water_store",
    RERA: "rera_store",
  };

  const processToStepsKey = {
    "Pollution Control Board": "pcb_steps",
    "Airport Authority": "airport_steps",
    "HMDA/GHMC": ["ghmc_steps", "hmda_steps"],
    Fire: "fire_steps",
    Water: "water_steps",
    RERA: "rera_steps",
  };
  const getLatestComment = (commentsField) => {
    if (!commentsField) return "";

    // If it's already a simple string (not JSON), return it
    if (typeof commentsField === "string" && !commentsField.startsWith("[")) {
      return commentsField;
    }

    try {
      // Try to parse as JSON array
      const commentsArray =
        typeof commentsField === "string"
          ? JSON.parse(commentsField)
          : commentsField;

      if (Array.isArray(commentsArray) && commentsArray.length > 0) {
        // Sort by date descending to get the latest
        const sorted = commentsArray.sort((a, b) => {
          const dateA = new Date(a.date || 0);
          const dateB = new Date(b.date || 0);
          return dateB - dateA; // Latest first
        });

        // Return the latest comment
        return sorted[0].comment || "";
      }

      return "";
    } catch (e) {
      // If parsing fails, return the original string
      return commentsField;
    }
  };

  const getActiveAmendment = (plantName) => {
    const plantKey = plantName.trim().toLowerCase();
    const amendmentCategory = activeAmendments[plantKey];

    if (!amendmentCategory) {
      return null;
    }

    const match = amendmentCategory.match(/AMEND(\d+)/i);
    if (match) {
      return parseInt(match[1]);
    }

    return null;
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const endpoints = [
          `${API_BASE_URL}/status-updates`,
          `${API_BASE_URL}/airport-status-updates`,
          `${API_BASE_URL}/ghmc-status-updates`,
          `${API_BASE_URL}/fire-status-updates`,
          `${API_BASE_URL}/water-status-updates`,
          `${API_BASE_URL}/rera-status-updates`,
        ];

        const promises = endpoints.map((url) =>
          fetch(url, {
            headers: {
              "Content-Type": "application/json",
            },
          }).then((res) => res.json()),
        );

        const results = await Promise.all(promises);

        let allData = [];
        const rawByProcess = {
          pcb_raw: [],
          airport_raw: [],
          ghmc_raw: [],
          fire_raw: [],
          water_raw: [],
          rera_raw: [],
        };
        const rawKeys = [
          "pcb_raw",
          "airport_raw",
          "ghmc_raw",
          "fire_raw",
          "water_raw",
          "rera_raw",
        ];

        results.forEach((data, idx) => {
          if (data.success && Array.isArray(data.data)) {
            allData = [...allData, ...data.data];
            rawByProcess[rawKeys[idx]] = data.data; // ✅ save raw data per process
          }
        });
        setRawStatusData(rawByProcess); // ✅ store it

        const plantsMap = {};
        const appCreatedDates = {};

        allData.forEach((update) => {
          const plantName = update.plant;

          if (!plantsMap[plantName]) {
            plantsMap[plantName] = {
              plant_name: plantName,
            };
          }

          if (update.created_at) {
            const key = `${plantName}`;
            if (
              !appCreatedDates[key] ||
              new Date(update.created_at) < new Date(appCreatedDates[key])
            ) {
              appCreatedDates[key] = update.created_at;
            }
          }
        });

        setApplicationCreatedDates(appCreatedDates);
        const uniquePlants = Object.values(plantsMap);

        const reportResponse = await fetch(`${API_BASE_URL}/report/data`, {
          headers: {
            "Content-Type": "application/json",
          },
        });

        const reportResult = await reportResponse.json();

        if (reportResult.success) {
          setReportData(reportResult.data);
        }

        const amendmentsResponse = await fetch(
          `${API_BASE_URL}/report/amendments`,
          {
            headers: {
              "Content-Type": "application/json",
            },
          },
        );

        const amendmentsResult = await amendmentsResponse.json();

        if (amendmentsResult.success) {
          console.log("All Amendments from API:", amendmentsResult.data); // ADD THIS
          const amendmentsMap = {};
          amendmentsResult.data.forEach((amend) => {
            const plantName = (amend.LOC || amend.loc || "")
              .trim()
              .toLowerCase();
            const category = amend.CATEGORY || "";
            amendmentsMap[plantName] = category;
          });
          setActiveAmendments(amendmentsMap);
        }

        const stepsResponse = await fetch(`${API_BASE_URL}/process-steps`, {
          headers: {
            "Content-Type": "application/json",
          },
        });

        const stepsResult = await stepsResponse.json();

        if (stepsResult.success) {
          setProcessSteps(stepsResult.data);
        }

        setPlants(uniquePlants);

        // ✅ NEW: Fetch PCB email data for assigned users dropdown
        try {
          const pcbEmailResponse = await fetch(
            `${API_BASE_URL}/pcb-emailsdata`,
            {
              headers: {
                "Content-Type": "application/json",
              },
            },
          );
          const pcbEmailResult = await pcbEmailResponse.json();
          if (Array.isArray(pcbEmailResult)) {
            setPcbEmailData(pcbEmailResult);
            const users = pcbEmailResult
              .map((item) => item.ASSIGNED_USRS)
              .filter((user) => user && user.trim() !== "");
            const uniqueUsers = [...new Set(users)];
            setAssignedUsersList(uniqueUsers);
          }
        } catch (emailErr) {
          console.error("Error fetching pcb email data:", emailErr);
        }

        setLoading(false);
      } catch (err) {
        console.error("Fetch error:", err);
        setError(err.message);
        setLoading(false);
        setPlants([]);
      }
    };

    fetchData();
  }, []);

  // ✅ NEW: When selectedAssignedUser changes, derive plants assigned to that user from pcb_store
  useEffect(() => {
    if (!selectedAssignedUser) {
      setUserWisePlants(plants);
      //   setUserWisePlants([]);
      return;
    }

    // Get ALL records for this user
    const userRecords = pcbEmailData.filter(
      (item) =>
        item.ASSIGNED_USRS &&
        item.ASSIGNED_USRS.trim().toLowerCase() ===
          selectedAssignedUser.trim().toLowerCase(),
    );

    // Collect all assigned process keys from every record
    const allAssignedKeys = new Set();
    userRecords.forEach((record) => {
      const assignedRaw = record.ASSIGNED_PROCESS || "";
      assignedRaw
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
        .forEach((key) => allAssignedKeys.add(key));
    });
    const assignedKeys = Array.from(allAssignedKeys);

    // Map process key → raw data key
    const processKeyToRawKey = {
      POLLUTION: "pcb_raw",
      AIRPORT: "airport_raw",
      FIRE: "fire_raw",
      GHMC: "ghmc_raw",
      HMDA: "ghmc_raw",
      WATER: "water_raw",
      RERA: "rera_raw",
    };

    const seen = new Set();
    const matchedPlants = [];

    assignedKeys.forEach((key) => {
      const rawKey = processKeyToRawKey[key];
      if (!rawKey || !rawStatusData[rawKey]) return;

      rawStatusData[rawKey].forEach((record) => {
        const assignedUsr = (record.assigned_usr || record.ASSIGNED_USR || "")
          .trim()
          .toLowerCase();
        const plantName = (
          record.plant ||
          record.LOC ||
          record.loc ||
          ""
        ).trim();

        if (
          plantName &&
          assignedUsr === selectedAssignedUser.trim().toLowerCase()
        ) {
          if (!seen.has(plantName.toLowerCase())) {
            seen.add(plantName.toLowerCase());
            matchedPlants.push({ plant_name: plantName });
          }
        }
      });
    });

    setUserWisePlants(matchedPlants);
  }, [selectedAssignedUser, rawStatusData, pcbEmailData]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef1.current && !searchRef1.current.contains(event.target)) {
        setShowSearch1(false);
      }
      if (searchRef2.current && !searchRef2.current.contains(event.target)) {
        setShowSearch2(false);
      }
      if (searchRef3.current && !searchRef3.current.contains(event.target)) {
        setShowSearch3(false);
      }
      // ✅ NEW
      if (searchRef4.current && !searchRef4.current.contains(event.target)) {
        setShowSearch4(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const calculateDuration = (startDate, endDate) => {
    if (!startDate || !endDate) return null;

    const start = new Date(startDate);
    const end = new Date(endDate);

    // If dates are invalid, return null
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return null;
    }

    // Set both dates to midnight to calculate full days
    const startMidnight = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate(),
    );
    const endMidnight = new Date(
      end.getFullYear(),
      end.getMonth(),
      end.getDate(),
    );

    const diffTime = Math.abs(endMidnight - startMidnight);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    // Add 1 to include both start and end dates
    return diffDays + 1;
  };

  const getAllRecordsForPlant = (plantName, processName) => {
    const dataKey = processToDataKey[processName];

    if (!dataKey || !reportData[dataKey]) {
      return [];
    }

    const storeData = reportData[dataKey];

    const matchingRecords = storeData.filter((record) => {
      const loc = record.LOC || record.loc;
      return loc && loc.trim().toLowerCase() === plantName.trim().toLowerCase();
    });

    return matchingRecords.sort((a, b) => {
      const dateA = new Date(a.created_at || a.APPLY_DT || 0);
      const dateB = new Date(b.created_at || b.APPLY_DT || 0);
      return dateA - dateB;
    });
  };

  const getProcessStepsWithStatus = (plantName, processName) => {
    const stepsKey = processToStepsKey[processName];

    if (!stepsKey) {
      return [];
    }

    let allSteps = [];

    const records = getAllRecordsForPlant(plantName, processName);

    if (processName === "Pollution Control Board") {
      const activeAmendment = getActiveAmendment(plantName);

      if (processSteps["pcb_steps"]) {
        allSteps = [...processSteps["pcb_steps"]];
      }

      if (allSteps.length === 0) {
        return [];
      }

      const sortedSteps = [...allSteps].sort((a, b) => {
        const levelA = parseInt(a.LEVEL) || 0;
        const levelB = parseInt(b.LEVEL) || 0;
        return levelA - levelB;
      });

      return sortedSteps.map((step, index) => {
        let matchingRecord = records.find((record) => {
          const recordProcess = record.PROCESS || record.STATUS || "";
          return (
            recordProcess.trim().toLowerCase() ===
            step.PROCESS.trim().toLowerCase()
          );
        });

        if (!matchingRecord) {
          return {
            stepName: activeAmendment
              ? `${step.PROCESS} (Amendment ${activeAmendment})`
              : step.PROCESS,
            level: step.LEVEL,
            status: "PENDING",
            date: "",
            comments: "",
            duration: null,
            applyDate: null,
            updatedAt: null,
          };
        }

        let isCompleted = false;
        let comments = "";
        let applyDate = "";
        let updatedDate = "";
        let duration = null;

        if (activeAmendment) {
          const amendPrefix = `AMEND${activeAmendment}_`;
          const statusField = matchingRecord[`${amendPrefix}STATUS`];
          const updatedField = matchingRecord[`${amendPrefix}UPDATED`];
          const amendDateField = matchingRecord[`${amendPrefix}DATE`];

          // CHANGE THIS LINE - use the helper function
          comments =
            getLatestComment(matchingRecord[`${amendPrefix}COMMENTS`]) || "";

          isCompleted =
            statusField !== null &&
            statusField !== undefined &&
            statusField !== "" &&
            (statusField.toString().trim().toLowerCase() === "yes" ||
              statusField.toString().trim().toLowerCase() === "completed" ||
              statusField.toString().trim().toLowerCase() === "done" ||
              statusField.toString().trim() === "1" ||
              statusField === 1 ||
              statusField === true);

          updatedDate = matchingRecord.updated_at || "";
          applyDate = amendDateField || "";

          if (isCompleted && applyDate && updatedDate) {
            duration = calculateDuration(applyDate, updatedDate);
          }
        } else {
          const updatedField = matchingRecord.UPDATED;
          comments = matchingRecord.COMMENTS || "";

          isCompleted =
            updatedField !== null &&
            updatedField !== undefined &&
            updatedField !== "" &&
            (updatedField.toString().trim().toLowerCase() === "yes" ||
              updatedField.toString().trim() === "1" ||
              updatedField === 1 ||
              updatedField === true ||
              updatedField.toString().trim().toLowerCase() === "completed" ||
              updatedField.toString().trim().toLowerCase() === "done");

          updatedDate = matchingRecord.updated_at || "";
          applyDate = matchingRecord.APPLY_DT || "";

          if (isCompleted && applyDate && updatedDate) {
            duration = calculateDuration(applyDate, updatedDate);
          }
        }

        return {
          stepName: activeAmendment
            ? `${step.PROCESS} (Amendment ${activeAmendment})`
            : step.PROCESS,
          level: step.LEVEL,
          status: isCompleted ? "COMPLETED" : "PENDING",
          date: applyDate,
          comments: comments,
          duration: duration,
          applyDate: applyDate,
          updatedAt: updatedDate,
        };
      });
    }
    if (processName === "Fire" && processSteps["fire_steps"]) {
      const baseSteps = [...processSteps["fire_steps"]];

      allSteps = baseSteps.map((step, index) => ({
        ...step,
        stepType: "Provisional NOC",
        displayName: `${step.PROCESS} (Provisional NOC)`,
      }));

      const ocSteps = baseSteps.map((step, index) => ({
        ...step,
        stepType: "OC",
        displayName: `${step.PROCESS} (OC Process)`,
      }));

      allSteps = [...allSteps, ...ocSteps];
    } else if (processName === "HMDA/GHMC" && Array.isArray(stepsKey)) {
      const organization = records.length > 0 ? records[0].Organization : null;

      if (organization) {
        const orgLower = organization.toLowerCase();
        if (orgLower.includes("ghmc")) {
          if (processSteps["ghmc_steps"]) {
            allSteps = [...processSteps["ghmc_steps"]];
          }
        } else if (orgLower.includes("hmda")) {
          if (processSteps["hmda_steps"]) {
            allSteps = [...processSteps["hmda_steps"]];
          }
        }
      } else {
        if (processSteps["ghmc_steps"]) {
          allSteps = [...processSteps["ghmc_steps"]];
        }
      }
    } else {
      const keys = Array.isArray(stepsKey) ? stepsKey : [stepsKey];

      keys.forEach((key) => {
        if (processSteps[key]) {
          allSteps = [...allSteps, ...processSteps[key]];
        }
      });
    }

    if (allSteps.length === 0) {
      return [];
    }

    const sortedSteps = [...allSteps].sort((a, b) => {
      const levelA = parseInt(a.LEVEL) || 0;
      const levelB = parseInt(b.LEVEL) || 0;
      if (processName === "Fire" && a.stepType && b.stepType) {
        if (a.stepType !== b.stepType) {
          return a.stepType === "Provisional NOC" ? -1 : 1;
        }
      }

      return levelA - levelB;
    });

    return sortedSteps.map((step, index) => {
      let matchingRecord = null;

      if (processName === "Fire" && step.stepType) {
        matchingRecord = records.find((record) => {
          const recordProcess = record.PROCESS || record.STATUS || "";
          const recordStepType = (record.STEPTYPE || "").toString().trim();

          const normalizedRecordStepType = recordStepType.toLowerCase();
          const normalizedStepType = step.stepType.toLowerCase();

          const normalizedRecordProcess = recordProcess.trim().toLowerCase();
          const normalizedStepProcess = step.PROCESS.trim().toLowerCase();

          let stepTypeMatch = false;

          if (step.stepType === "Provisional NOC") {
            stepTypeMatch =
              normalizedRecordStepType.includes("provisional") ||
              normalizedRecordStepType.includes("noc") ||
              normalizedRecordStepType === "provisional noc";
          } else if (step.stepType === "OC") {
            stepTypeMatch =
              (normalizedRecordStepType.includes("oc") &&
                !normalizedRecordStepType.includes("noc")) ||
              normalizedRecordStepType === "oc process" ||
              normalizedRecordStepType === "occupancy certificate" ||
              normalizedRecordStepType === "oc";
          }

          const processMatch =
            normalizedRecordProcess === normalizedStepProcess;

          return processMatch && stepTypeMatch;
        });
      } else {
        matchingRecord = records.find((record) => {
          const recordProcess = record.PROCESS || record.STATUS || "";
          return (
            recordProcess.trim().toLowerCase() ===
            step.PROCESS.trim().toLowerCase()
          );
        });
      }

      let isCompleted = false;
      let stepDate = "";
      let stepComments = "";
      let duration = null;

      if (matchingRecord) {
        stepDate = matchingRecord.APPLY_DT || matchingRecord.applyDate || "";
        stepComments = matchingRecord.COMMENTS || matchingRecord.Comments || "";
        // For Water process, also check REASON field
        if (processName === "Water" && !stepComments && matchingRecord.REASON) {
          stepComments = matchingRecord.REASON;
        }
        // For Fire process, check the appropriate field based on step type
        let updatedField;
        if (processName === "Fire" && step.stepType) {
          if (step.stepType === "OC") {
            // For OC steps, check OC_UPDATED field
            updatedField = matchingRecord.OC_UPDATED;
          } else {
            // For Provisional NOC steps, check UPDATED field
            updatedField = matchingRecord.UPDATED;
          }
        } else {
          // For other processes, use UPDATED field
          updatedField = matchingRecord.UPDATED;
        }

        const applyDate =
          matchingRecord.APPLY_DT || matchingRecord.applyDate || "";
        const updatedDate = matchingRecord.updated_at || "";

        if (updatedField !== null && updatedField !== undefined) {
          const updatedStr = updatedField.toString().trim().toUpperCase();

          isCompleted =
            updatedStr === "YES" ||
            updatedStr === "1" ||
            updatedField === 1 ||
            updatedField === true ||
            updatedStr === "COMPLETED" ||
            updatedStr === "DONE" ||
            updatedStr === "TRUE";
        } else {
          // If UPDATED field doesn't exist or is empty, step is PENDING
          isCompleted = false;
        }

        // Calculate duration using APPLY_DT and updated_at
        if (isCompleted && applyDate && updatedDate) {
          duration = calculateDuration(applyDate, updatedDate);
        }
      } else {
        isCompleted = false;
      }

      return {
        stepName: step.displayName || step.PROCESS,
        level: step.LEVEL,
        status: isCompleted ? "COMPLETED" : "PENDING",
        date: stepDate,
        comments: stepComments,
        duration: duration,
        applyDate: stepDate,
        updatedAt: matchingRecord ? matchingRecord.updated_at || "" : "",
        stepType: step.stepType || null,
      };
    });
  };

  const hasCompletedAllProcesses = (plantName) => {
    for (const process of processes) {
      const stepsWithStatus = getProcessStepsWithStatus(plantName, process);

      if (stepsWithStatus.length === 0) {
        return false;
      }

      const allCompleted = stepsWithStatus.every(
        (step) => step.status === "COMPLETED",
      );

      if (!allCompleted) {
        return false;
      }
    }

    return true;
  };

  const filteredPlants1 = plants
    .filter((plant) => !hasCompletedAllProcesses(plant.plant_name))
    .filter((plant) =>
      plant.plant_name?.toLowerCase().includes(searchTerm1.toLowerCase()),
    );

  const filteredPlants2 = plants
    .filter((plant) => !hasCompletedAllProcesses(plant.plant_name))
    .filter((plant) =>
      plant.plant_name?.toLowerCase().includes(searchTerm2.toLowerCase()),
    );

  // Get completed plants
  const completedPlants = plants.filter((plant) =>
    hasCompletedAllProcesses(plant.plant_name),
  );
  const filteredPlants3 = completedPlants.filter((plant) =>
    plant.plant_name?.toLowerCase().includes(searchTerm3.toLowerCase()),
  );

  // ✅ NEW: Filtered user-wise plants
  const filteredUserWisePlants = userWisePlants.filter((plant) =>
    plant.plant_name?.toLowerCase().includes(searchTerm4.toLowerCase()),
  );

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch (e) {
      return dateStr;
    }
  };

  const getCellData = (plantName, processName) => {
    const dataKey = processToDataKey[processName];

    if (!dataKey || !reportData[dataKey]) {
      return { process: "-", date: "", comments: "" };
    }

    const storeData = reportData[dataKey];
    const matchingRecords = storeData.filter((record) => {
      const loc = record.LOC || record.loc;
      return loc && loc.trim().toLowerCase() === plantName.trim().toLowerCase();
    });

    if (matchingRecords.length === 0)
      return { process: "-", date: "", comments: "" };

    // Get step definitions for level mapping
    const stepsKey = processToStepsKey[processName];
    let relevantSteps = [];
    if (Array.isArray(stepsKey)) {
      relevantSteps = [
        ...(processSteps["ghmc_steps"] || []),
        ...(processSteps["hmda_steps"] || []),
      ];
    } else {
      relevantSteps = processSteps[stepsKey] || [];
    }

    // --- SPECIAL HANDLING FOR POLLUTION CONTROL BOARD WITH ACTIVE AMENDMENT ---
    if (processName === "Pollution Control Board") {
      const activeAmendment = getActiveAmendment(plantName);
      console.log("activeamendment", activeAmendment, "-", plantName);
      if (activeAmendment) {
        // Filter completed steps using the amendment's STATUS field
        const completedRecords = matchingRecords.filter((record) => {
          const statusField = record[`AMEND${activeAmendment}_STATUS`];
          return (
            statusField !== null &&
            statusField !== undefined &&
            statusField !== "" &&
            (statusField.toString().trim().toLowerCase() === "yes" ||
              statusField.toString().trim().toLowerCase() === "completed" ||
              statusField.toString().trim().toLowerCase() === "done" ||
              statusField.toString().trim() === "1" ||
              statusField === 1 ||
              statusField === true)
          );
        });

        let displayRecord = null;

        if (completedRecords.length > 0) {
          // Among completed steps, pick the one with the highest LEVEL
          displayRecord = completedRecords.sort((a, b) => {
            const stepA = relevantSteps.find(
              (s) => s.PROCESS === (a.PROCESS || a.STATUS),
            );
            const stepB = relevantSteps.find(
              (s) => s.PROCESS === (b.PROCESS || b.STATUS),
            );
            const levelA = parseInt(stepA?.LEVEL) || 0;
            const levelB = parseInt(stepB?.LEVEL) || 0;
            if (levelB === levelA) {
              // If same level, use the most recently updated record (base updated_at)
              return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
            }
            return levelB - levelA; // highest level first
          })[0];
        } else {
          // No completed steps → show the most recently updated pending record
          displayRecord = matchingRecords.sort((a, b) => {
            return (
              new Date(b.updated_at || b.created_at || 0) -
              new Date(a.updated_at || a.created_at || 0)
            );
          })[0];
        }

        if (displayRecord) {
          // Use amendment fields if available, otherwise fall back to base fields
          let comments =
            displayRecord[`AMEND${activeAmendment}_COMMENTS`] ||
            displayRecord.COMMENTS ||
            displayRecord.Comments ||
            "";
          // (Water specific fallback is kept for completeness but irrelevant here)
          if (processName === "Water" && !comments && displayRecord.REASON) {
            comments = displayRecord.REASON;
          }

          return {
            // Append amendment info to the displayed process name
            process:
              (displayRecord.PROCESS || displayRecord.STATUS || "PENDING") +
              ` (Amendment ${activeAmendment})`,
            date:
              displayRecord[`AMEND${activeAmendment}_DATE`] ||
              displayRecord.APPLY_DT ||
              displayRecord.applyDate ||
              "",
            comments: comments,
          };
        }
      }
    }
    // --- END OF PCB AMENDMENT HANDLING ---

    // --- ORIGINAL LOGIC (for non amendment cases and other processes) ---
    // Separate completed vs pending records based on base UPDATED field
    const completedRecords = matchingRecords.filter((record) => {
      const val = record.UPDATED || record.OC_UPDATED; // supports Fire and others
      return (
        val &&
        (val.toString().toUpperCase() === "YES" || val === 1 || val === true)
      );
    });

    let displayRecord = null;

    if (completedRecords.length > 0) {
      displayRecord = completedRecords.sort((a, b) => {
        const stepA = relevantSteps.find(
          (s) => s.PROCESS === (a.PROCESS || a.STATUS),
        );
        const stepB = relevantSteps.find(
          (s) => s.PROCESS === (b.PROCESS || b.STATUS),
        );
        const levelA = parseInt(stepA?.LEVEL) || 0;
        const levelB = parseInt(stepB?.LEVEL) || 0;
        if (levelB === levelA) {
          return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
        }
        return levelB - levelA;
      })[0];
    } else {
      displayRecord = matchingRecords.sort((a, b) => {
        return (
          new Date(b.updated_at || b.created_at || 0) -
          new Date(a.updated_at || a.created_at || 0)
        );
      })[0];
    }

    if (displayRecord) {
      let comments = displayRecord.COMMENTS || displayRecord.Comments || "";
      if (processName === "Water" && !comments && displayRecord.REASON) {
        comments = displayRecord.REASON;
      }
      return {
        process: displayRecord.PROCESS || displayRecord.STATUS || "PENDING",
        date: displayRecord.APPLY_DT || displayRecord.applyDate || "",
        comments: comments,
      };
    }

    return { process: "-", date: "", comments: "" };
  };

  const getUserSpecificCellData = (plantName, processName, targetUser) => {
    const dataKey = processToDataKey[processName];
    if (!dataKey || !reportData[dataKey] || !targetUser) {
      return { process: "-", date: "", comments: "" };
    }

    // Filter records by BOTH Plant and the Selected User
    const matchingRecords = reportData[dataKey].filter((record) => {
      const loc = record.LOC || record.loc;
      // Check both lowercase and uppercase keys for the assigned user
      const assigned = (record.assigned_usr || record.ASSIGNED_USR || "")
        .trim()
        .toLowerCase();

      return (
        loc &&
        loc.trim().toLowerCase() === plantName.trim().toLowerCase() &&
        assigned === targetUser.trim().toLowerCase()
      );
    });

    // If Manisha has NO records for this process for this plant, return "-"
    if (matchingRecords.length === 0)
      return { process: "-", date: "", comments: "" };

    // --- AMENDMENT LOGIC FOR PCB ---
    if (processName === "Pollution Control Board") {
      const activeAmendment = getActiveAmendment(plantName);
      if (activeAmendment) {
        const completedRecords = matchingRecords.filter((record) => {
          const val = record[`AMEND${activeAmendment}_STATUS`];
          return (
            val &&
            (val.toString().toUpperCase() === "YES" ||
              val === 1 ||
              val === true)
          );
        });

        const displayRecord =
          completedRecords.length > 0
            ? completedRecords.sort(
                (a, b) =>
                  new Date(b.updated_at || 0) - new Date(a.updated_at || 0),
              )[0]
            : matchingRecords.sort(
                (a, b) =>
                  new Date(b.updated_at || 0) - new Date(a.updated_at || 0),
              )[0];

        return {
          process:
            (displayRecord.PROCESS || "PENDING") +
            ` (Amendment ${activeAmendment})`,
          date:
            displayRecord[`AMEND${activeAmendment}_DATE`] ||
            displayRecord.APPLY_DT ||
            "",
          comments:
            getLatestComment(
              displayRecord[`AMEND${activeAmendment}_COMMENTS`],
            ) ||
            displayRecord.COMMENTS ||
            "",
        };
      }
    }

    // Pick the latest record belonging to this specific user
    const displayRecord = matchingRecords.sort((a, b) => {
      return (
        new Date(b.updated_at || b.created_at || 0) -
        new Date(a.updated_at || a.created_at || 0)
      );
    })[0];

    return {
      process: displayRecord.PROCESS || displayRecord.STATUS || "PENDING",
      date: displayRecord.APPLY_DT || displayRecord.applyDate || "",
      comments: displayRecord.COMMENTS || displayRecord.Comments || "",
    };
  };

  const getCompletedPlantCellData = (plantName, processName) => {
    // For completed plants, simply return "ALL PROCESS COMPLETED" text
    return {
      process: "ALL PROCESS COMPLETED",
      date: "",
      comments: "All steps completed successfully",
    };
  };

  const downloadFirstTableAsExcel = () => {
    let csvContent = "";

    // Combine status, date, and comments into one column per process
    const headers = ["S.No", "PLANTS", ...processes];
    csvContent += headers.join(",") + "\n";

    filteredPlants1.forEach((plant, rowIndex) => {
      const row = [rowIndex + 1, `"${plant.plant_name || "Unknown Plant"}"`];

      processes.forEach((process) => {
        const cellData = getCellData(plant.plant_name, process);

        // Format the cell content exactly like in the table view
        let cellContent = cellData.process || "";

        if (cellData.date && cellData.date.trim() !== "") {
          cellContent += `\n ${formatDate(cellData.date)}`;
        }

        if (cellData.comments && cellData.comments.trim() !== "") {
          cellContent += `\n ${cellData.comments}`;
        }

        // Wrap in quotes to preserve the content structure
        row.push(`"${cellContent.replace(/"/g, '""')}"`);
      });

      csvContent += row.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Work_In_Progress_Plants_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadSecondTableAsExcel = () => {
    let csvContent = "";

    const headers = ["S.No", "PLANTS", ...processes];
    csvContent += headers.join(",") + "\n";

    filteredPlants2.forEach((plant, rowIndex) => {
      const row = [rowIndex + 1, `"${plant.plant_name || "Unknown Plant"}"`];

      processes.forEach((process) => {
        const stepsWithStatus = getProcessStepsWithStatus(
          plant.plant_name,
          process,
        );

        if (stepsWithStatus.length > 0) {
          const stepsSummary = stepsWithStatus
            .map((step) => {
              let info = `${step.stepName}: ${step.status}`;
              if (step.status === "COMPLETED" && step.date) {
                info += ` (${formatDate(step.date)})`;
              }
              if (step.status === "COMPLETED" && step.duration !== null) {
                info += ` - Duration: ${step.duration} days`;
              }
              if (step.status === "COMPLETED" && step.comments) {
                info += ` - ${step.comments}`;
              }
              return info;
            })
            .join(" | ");
          row.push(`"${stepsSummary}"`);
        } else {
          row.push('"No steps available"');
        }
      });

      csvContent += row.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Detailed_Process_Steps_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadThirdTableAsExcel = () => {
    let csvContent = "";

    const headers = [
      "S.No",
      "PLANTS",
      ...processes.map((p) => `${p} (Status)`),
      ...processes.map((p) => `${p} (Comments)`),
    ];
    csvContent += headers.join(",") + "\n";

    filteredPlants3.forEach((plant, rowIndex) => {
      const row = [rowIndex + 1, `"${plant.plant_name || "Unknown Plant"}"`];

      processes.forEach((process) => {
        const cellData = getCompletedPlantCellData(plant.plant_name, process);
        row.push(`"${cellData.process}"`);
        row.push(`"${cellData.comments}"`);
      });

      csvContent += row.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Completed_Plants_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ✅ UPDATED: Download 4th table — same structure as 1st table (getCellData style)
  //   const downloadFourthTableAsExcel = () => {
  //     if (!selectedAssignedUser) return;
  //     let csvContent = "";

  //     const headers = ["S.No", "PLANTS", "ASSIGNED USER", ...selectedUserProcesses];
  //     csvContent += headers.join(",") + "\n";

  //     filteredUserWisePlants.forEach((plant, rowIndex) => {
  //       const row = [rowIndex + 1, `"${plant.plant_name || "Unknown Plant"}"`,
  //         `"${selectedAssignedUser}"` // This adds the user to the 3rd column in CSV
  //         ];

  //       selectedUserProcesses.forEach((process) => {
  //         const cellData = getCellData(plant.plant_name, process, selectedAssignedUser);

  //         let cellContent = cellData.process || "";
  //         if (cellData.date && cellData.date.trim() !== "") {
  //           cellContent += `\n ${formatDate(cellData.date)}`;
  //         }
  //         if (cellData.comments && cellData.comments.trim() !== "") {
  //           cellContent += `\n ${cellData.comments}`;
  //         }
  //         row.push(`"${cellContent.replace(/"/g, '""')}"`);
  //       });

  //       csvContent += row.join(",") + "\n";
  //     });

  //     const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  //     const link = document.createElement("a");
  //     const url = URL.createObjectURL(blob);
  //     link.setAttribute("href", url);
  //     link.setAttribute(
  //       "download",
  //       `User_Wise_Process_${selectedAssignedUser}_${new Date().toISOString().split("T")[0]}.csv`,
  //     );
  //     link.style.visibility = "hidden";
  //     document.body.appendChild(link);
  //     link.click();
  //     document.body.removeChild(link);
  //   };

  // const downloadFourthTableAsExcel = () => {
  //     // ✅ 1. Changed: Removed the 'if (!selectedAssignedUser) return' to allow download on page load
  //     const displayUser = selectedAssignedUser || "All_Users";
  //     let csvContent = "";

  //     const headers = ["S.No", "PLANTS", "ASSIGNED USER", ...selectedUserProcesses];
  //     csvContent += headers.join(",") + "\n";

  //     filteredUserWisePlants.forEach((plant, rowIndex) => {
  //       const row = [
  //         rowIndex + 1,
  //         `"${plant.plant_name || "Unknown Plant"}"`,
  //         `"${selectedAssignedUser || "System Wide"}"` // ✅ 2. Added: Shows specific user or "System Wide" in the col
  //       ];

  //       selectedUserProcesses.forEach((process) => {
  //         // ✅ 3. Added Logic: Use getUserSpecificCellData if user is selected, else use general getCellData
  //         const cellData = selectedAssignedUser
  //             ? getUserSpecificCellData(plant.plant_name, process, selectedAssignedUser)
  //             : getCellData(plant.plant_name, process);

  //         let cellContent = cellData.process || "";

  //         // ✅ 4. Added: If in "All" view, append the assigned user's name inside the process cell for clarity
  //         if (!selectedAssignedUser && cellData.process !== "-") {
  //           const rawKey = processToRawKey[process];
  //           const rawRecord = rawStatusData[rawKey]?.find(r => (r.plant || r.LOC || r.loc) === plant.plant_name);
  //           const assignedTo = rawRecord?.assigned_usr || rawRecord?.ASSIGNED_USR || "Unassigned";
  //           cellContent += ` (Assigned: ${assignedTo})`;
  //         }

  //         if (cellData.date && cellData.date.trim() !== "") {
  //           cellContent += `\n ${formatDate(cellData.date)}`;
  //         }
  //         if (cellData.comments && cellData.comments.trim() !== "") {
  //           cellContent += `\n ${cellData.comments}`;
  //         }
  //         row.push(`"${cellContent.replace(/"/g, '""')}"`);
  //       });

  //       csvContent += row.join(",") + "\n";
  //     });

  //     const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  //     const link = document.createElement("a");
  //     const url = URL.createObjectURL(blob);
  //     link.setAttribute("href", url);
  //     link.setAttribute(
  //       "download",
  //       `User_Wise_Process_${displayUser}_${new Date().toISOString().split("T")[0]}.csv`,
  //     );
  //     link.style.visibility = "hidden";
  //     document.body.appendChild(link);
  //     link.click();
  //     document.body.removeChild(link);
  //   };

// const downloadFourthTableAsExcel = () => {
//     const displayFileName = selectedAssignedUser || "All_Users";
//     let csvContent = "";

//     // ✅ 1. CREATE DYNAMIC HEADERS: Status and User columns for each process
//     const headers = ["S.No", "PLANTS"];
//     selectedUserProcesses.forEach((p) => {
//       headers.push(`"${p} Status"`);
//       headers.push(`"${p} Assigned User"`);
//     });
//     csvContent += headers.join(",") + "\n";

//     filteredUserWisePlants.forEach((plant, rowIndex) => {
//       const row = [
//         rowIndex + 1,
//         `"${plant.plant_name || "Unknown Plant"}"`
//       ];

//       selectedUserProcesses.forEach((process) => {
//         // ✅ 2. Get the status data (Approved/Pending/etc)
//         const cellData = selectedAssignedUser
//           ? getUserSpecificCellData(plant.plant_name, process, selectedAssignedUser)
//           : getCellData(plant.plant_name, process);

//         // ✅ 3. Find the SPECIFIC user for this process and plant
//         const dataKey = processToDataKey[process]; 
//         const plantRecords = reportData[dataKey]?.filter(
//           (r) => (r.LOC || r.loc || r.plant) === plant.plant_name
//         ) || [];

//         const recordWithUser = plantRecords.find(
//           (r) => r.ASSIGNED_USR || r.assigned_usr || r.ASSIGNED_USER || r.assigned_user
//         );

//         const assignedTo = recordWithUser 
//           ? (recordWithUser.ASSIGNED_USR || recordWithUser.assigned_usr || recordWithUser.ASSIGNED_USER || recordWithUser.assigned_user)
//           : "Unassigned";

//         // ✅ 4. Prepare the Status Cell (Process + Date + Comments)
//         let statusInfo = cellData.process || "";
//         if (cellData.date && cellData.date.trim() !== "") {
//           statusInfo += ` | Date: ${formatDate(cellData.date)}`;
//         }
//         if (cellData.comments && cellData.comments.trim() !== "") {
//           statusInfo += ` | Msg: ${cellData.comments.replace(/"/g, '""')}`;
//         }

//         // ✅ 5. PUSH TWO SEPARATE COLUMNS FOR EACH PROCESS
//         row.push(`"${statusInfo}"`); // Column: Process Status
//         row.push(`"${assignedTo}"`); // Column: Assigned User
//       });

//       csvContent += row.join(",") + "\n";
//     });

//     // Create and trigger download
//     const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
//     const link = document.createElement("a");
//     const url = URL.createObjectURL(blob);
//     link.setAttribute("href", url);
//     link.setAttribute(
//       "download",
//       `User_Wise_Detailed_Report_${displayFileName}_${new Date().toISOString().split("T")[0]}.csv`
//     );
//     link.style.visibility = "hidden";
//     document.body.appendChild(link);
//     link.click();
//     document.body.removeChild(link);
//   };


const downloadFourthTableAsExcel = () => {
    const isFiltered = !!selectedAssignedUser; // Check if a user is selected
    const displayFileName = selectedAssignedUser || "All_Users";
    let csvContent = "";

    // ✅ 1. DYNAMIC HEADERS: 
    // Uses 'selectedUserProcesses' which automatically filters columns 
    // to ONLY show that user's assigned categories if one is selected.
    const headers = ["S.No", "PLANTS"];
    selectedUserProcesses.forEach((p) => {
      headers.push(`"${p} Status"`);
      headers.push(`"${p} Assigned User"`);
    });
    csvContent += headers.join(",") + "\n";

    // ✅ 2. DYNAMIC ROWS:
    // Uses 'filteredUserWisePlants' which is already restricted 
    // to that user's plants via the useEffect logic.
    filteredUserWisePlants.forEach((plant, rowIndex) => {
      const row = [
        rowIndex + 1,
        `"${plant.plant_name || "Unknown Plant"}"`
      ];

      selectedUserProcesses.forEach((process) => {
        // Get data specific to this user if filtered, otherwise general latest data
        const cellData = isFiltered
          ? getUserSpecificCellData(plant.plant_name, process, selectedAssignedUser)
          : getCellData(plant.plant_name, process);

        // Determine who to show in the "Assigned User" column
        let assignedTo = "Unassigned";
        if (isFiltered) {
          // If we are in user-specific mode, if there is data, it belongs to the selected user
          assignedTo = cellData.process !== "-" ? selectedAssignedUser : "-";
        } else {
          // If in "All" mode, look up the owner for this specific process/plant from the store
          const dataKey = processToDataKey[process]; 
          const plantRecords = reportData[dataKey]?.filter(
            (r) => (r.LOC || r.loc || r.plant) === plant.plant_name
          ) || [];
          const recordWithUser = plantRecords.find(
            (r) => r.ASSIGNED_USR || r.assigned_usr || r.ASSIGNED_USER || r.assigned_user
          );
          assignedTo = recordWithUser 
            ? (recordWithUser.ASSIGNED_USR || recordWithUser.assigned_usr || recordWithUser.ASSIGNED_USER || recordWithUser.assigned_user)
            : "Unassigned";
        }

        // Prepare the Status Cell
        let statusInfo = cellData.process || "";
        if (cellData.date && cellData.date.trim() !== "") {
          statusInfo += ` | Date: ${formatDate(cellData.date)}`;
        }
        if (cellData.comments && cellData.comments.trim() !== "") {
          statusInfo += ` | Msg: ${cellData.comments.replace(/"/g, '""')}`;
        }

        row.push(`"${statusInfo}"`);
        row.push(`"${assignedTo}"`);
      });

      csvContent += row.join(",") + "\n";
    });

    // Create and trigger download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `User_Wise_Detailed_Report_${displayFileName}_${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  
  const CompactSearchBar = ({
    searchTerm,
    setSearchTerm,
    showSearch,
    setShowSearch,
    placeholder,
    resultCount,
    totalCount,
  }) => {
    const inputRef = useRef(null);

    useEffect(() => {
      if (showSearch && inputRef.current) {
        inputRef.current.focus();
      }
    }, [showSearch]);

    return (
      <div style={{ position: "relative" }} ref={searchRef1}>
        <button
          onClick={() => setShowSearch(!showSearch)}
          style={{
            backgroundColor: "#2196F3",
            color: "white",
            border: "none",
            padding: "8px 16px",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: "600",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            transition: "background-color 0.3s",
            width: "120px",
            justifyContent: "center",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#1976D2")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "#2196F3")
          }
        >
          <span>🔍</span>
          <span>Search</span>
        </button>

        {showSearch && (
          <div
            style={{
              position: "absolute",
              top: "100%",
              right: 0,
              marginTop: "5px",
              backgroundColor: "white",
              border: "1px solid #ddd",
              borderRadius: "6px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              zIndex: 100,
              width: "250px",
              padding: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <input
                ref={inputRef}
                type="text"
                placeholder={placeholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  flex: 1,
                  padding: "8px 12px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  fontSize: "12px",
                  outline: "none",
                  transition: "border-color 0.3s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#2196F3")}
                onBlur={(e) => (e.target.style.borderColor = "#ddd")}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#999",
                    cursor: "pointer",
                    fontSize: "14px",
                    marginLeft: "8px",
                    padding: "4px",
                  }}
                >
                  ✕
                </button>
              )}
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "#666",
                textAlign: "center",
                padding: "4px",
                borderTop: "1px solid #eee",
                marginTop: "8px",
              }}
            >
              Showing {resultCount} of {totalCount} plants
            </div>
          </div>
        )}
      </div>
    );
  };

  const CompactSearchBar2 = ({
    searchTerm,
    setSearchTerm,
    showSearch,
    setShowSearch,
    placeholder,
    resultCount,
    totalCount,
  }) => {
    const inputRef = useRef(null);

    useEffect(() => {
      if (showSearch && inputRef.current) {
        inputRef.current.focus();
      }
    }, [showSearch]);

    return (
      <div style={{ position: "relative" }} ref={searchRef2}>
        <button
          onClick={() => setShowSearch(!showSearch)}
          style={{
            backgroundColor: "#2196F3",
            color: "white",
            border: "none",
            padding: "8px 16px",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: "600",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            transition: "background-color 0.3s",
            width: "120px",
            justifyContent: "center",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#1976D2")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "#2196F3")
          }
        >
          <span>🔍</span>
          <span>Search</span>
        </button>

        {showSearch && (
          <div
            style={{
              position: "absolute",
              top: "100%",
              right: 0,
              marginTop: "5px",
              backgroundColor: "white",
              border: "1px solid #ddd",
              borderRadius: "6px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              zIndex: 100,
              width: "250px",
              padding: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <input
                ref={inputRef}
                type="text"
                placeholder={placeholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  flex: 1,
                  padding: "8px 12px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  fontSize: "12px",
                  outline: "none",
                  transition: "border-color 0.3s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#2196F3")}
                onBlur={(e) => (e.currentTarget.style.borderColor = "#ddd")}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#999",
                    cursor: "pointer",
                    fontSize: "14px",
                    marginLeft: "8px",
                    padding: "4px",
                  }}
                >
                  ✕
                </button>
              )}
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "#666",
                textAlign: "center",
                padding: "4px",
                borderTop: "1px solid #eee",
                marginTop: "8px",
              }}
            >
              Showing {resultCount} of {totalCount} plants
            </div>
          </div>
        )}
      </div>
    );
  };

  const CompactSearchBar3 = ({
    searchTerm,
    setSearchTerm,
    showSearch,
    setShowSearch,
    placeholder,
    resultCount,
    totalCount,
  }) => {
    const inputRef = useRef(null);

    useEffect(() => {
      if (showSearch && inputRef.current) {
        inputRef.current.focus();
      }
    }, [showSearch]);

    return (
      <div style={{ position: "relative" }} ref={searchRef3}>
        <button
          onClick={() => setShowSearch(!showSearch)}
          style={{
            backgroundColor: "#2196F3",
            color: "white",
            border: "none",
            padding: "8px 16px",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: "600",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            transition: "background-color 0.3s",
            width: "120px",
            justifyContent: "center",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#1976D2")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "#2196F3")
          }
        >
          <span>🔍</span>
          <span>Search</span>
        </button>

        {showSearch && (
          <div
            style={{
              position: "absolute",
              top: "100%",
              right: 0,
              marginTop: "5px",
              backgroundColor: "white",
              border: "1px solid #ddd",
              borderRadius: "6px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              zIndex: 100,
              width: "250px",
              padding: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <input
                ref={inputRef}
                type="text"
                placeholder={placeholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  flex: 1,
                  padding: "8px 12px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  fontSize: "12px",
                  outline: "none",
                  transition: "border-color 0.3s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#2196F3")}
                onBlur={(e) => (e.target.style.borderColor = "#ddd")}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#999",
                    cursor: "pointer",
                    fontSize: "14px",
                    marginLeft: "8px",
                    padding: "4px",
                  }}
                >
                  ✕
                </button>
              )}
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "#666",
                textAlign: "center",
                padding: "4px",
                borderTop: "1px solid #eee",
                marginTop: "8px",
              }}
            >
              Showing {resultCount} of {totalCount} plants
            </div>
          </div>
        )}
      </div>
    );
  };

  // ✅ NEW: CompactSearchBar4 for the 4th table
  const CompactSearchBar4 = ({
    searchTerm,
    setSearchTerm,
    showSearch,
    setShowSearch,
    placeholder,
    resultCount,
    totalCount,
  }) => {
    const inputRef = useRef(null);

    useEffect(() => {
      if (showSearch && inputRef.current) {
        inputRef.current.focus();
      }
    }, [showSearch]);

    return (
      <div style={{ position: "relative" }} ref={searchRef4}>
        <button
          onClick={() => setShowSearch(!showSearch)}
          style={{
            backgroundColor: "#2196F3",
            color: "white",
            border: "none",
            padding: "8px 16px",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: "600",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            transition: "background-color 0.3s",
            width: "120px",
            justifyContent: "center",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#1976D2")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "#2196F3")
          }
        >
          <span>🔍</span>
          <span>Search</span>
        </button>

        {showSearch && (
          <div
            style={{
              position: "absolute",
              top: "100%",
              right: 0,
              marginTop: "5px",
              backgroundColor: "white",
              border: "1px solid #ddd",
              borderRadius: "6px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              zIndex: 100,
              width: "250px",
              padding: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <input
                ref={inputRef}
                type="text"
                placeholder={placeholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  flex: 1,
                  padding: "8px 12px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  fontSize: "12px",
                  outline: "none",
                  transition: "border-color 0.3s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#2196F3")}
                onBlur={(e) => (e.target.style.borderColor = "#ddd")}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#999",
                    cursor: "pointer",
                    fontSize: "14px",
                    marginLeft: "8px",
                    padding: "4px",
                  }}
                >
                  ✕
                </button>
              )}
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "#666",
                textAlign: "center",
                padding: "4px",
                borderTop: "1px solid #eee",
                marginTop: "8px",
              }}
            >
              Showing {resultCount} of {totalCount} plants
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderFirstTable = (title) => (
    <div
      style={{
        marginBottom: "15px",
        flex: "0 0 auto", // Don't allow this to grow or shrink
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "6px",
        }}
      >
        <h3
          style={{
            margin: "0",
            color: "#333",
            fontSize: "14px",
            fontWeight: "bold",
          }}
        >
          {title}
        </h3>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <CompactSearchBar
            searchTerm={searchTerm1}
            setSearchTerm={setSearchTerm1}
            showSearch={showSearch1}
            setShowSearch={setShowSearch1}
            placeholder="Search plants..."
            resultCount={filteredPlants1.length}
            totalCount={plants.length}
          />
          <button
            onClick={downloadFirstTableAsExcel}
            style={{
              backgroundColor: "#4caf50",
              color: "white",
              border: "none",
              padding: "8px 16px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              transition: "background-color 0.3s",
              width: "120px",
              justifyContent: "center",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.backgroundColor = "#45a049")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.backgroundColor = "#4caf50")
            }
          >
            <span>⬇️</span>
            <span>Download</span>
          </button>
        </div>
      </div>

      <div
        style={{
          height: "300px", // Fixed height
          overflowX: "auto",
          overflowY: "auto",
          backgroundColor: "#fff",
          border: "1px solid #ddd",
          borderRadius: "8px",
          position: "relative",
        }}
      >
        <table
          style={{
            borderCollapse: "collapse",
            backgroundColor: "#fff",
            fontSize: "11px",
            width: "100%",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  backgroundColor: "#2196F3",
                  color: "white",
                  padding: "10px 8px",
                  textAlign: "center",
                  fontWeight: "bold",
                  border: "1px solid #ddd",
                  fontSize: "12px",
                  minWidth: "60px",
                  position: "sticky",
                  top: 0,
                  zIndex: 10,
                }}
              >
                S.No
              </th>
              <th
                style={{
                  backgroundColor: "#2196F3",
                  color: "white",
                  padding: "10px 12px",
                  textAlign: "left",
                  fontWeight: "bold",
                  border: "1px solid #ddd",
                  fontSize: "12px",
                  minWidth: "200px",
                  position: "sticky",
                  top: 0,
                  zIndex: 10,
                }}
              >
                PLANTS
              </th>
              {processes.map((process, index) => {
                const colors = processColors[process] || {
                  gradient: "#2196F3",
                  textColor: "white",
                };
                return (
                  <th
                    key={index}
                    style={{
                      background: colors.gradient,
                      color: colors.textColor,
                      padding: "10px 12px",
                      textAlign: "center",
                      fontWeight: "bold",
                      border: "1px solid #ddd",
                      fontSize: "12px",
                      minWidth: process === "Fire" ? "220px" : "180px",
                      position: "sticky",
                      top: 0,
                      zIndex: 10,
                    }}
                  >
                    {process}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredPlants1.length === 0 ? (
              <tr>
                <td
                  colSpan={processes.length + 2}
                  style={{
                    textAlign: "center",
                    padding: "20px",
                    color: "#999",
                    fontStyle: "italic",
                  }}
                >
                  {searchTerm1
                    ? `No plants found matching "${searchTerm1}"`
                    : "No plants available"}
                </td>
              </tr>
            ) : (
              filteredPlants1.map((plant, rowIndex) => (
                <tr
                  key={rowIndex}
                  style={{
                    transition: "background-color 0.3s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.backgroundColor = "#f0f7ff")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.backgroundColor = "transparent")
                  }
                >
                  <td
                    style={{
                      backgroundColor: "#f5f5f5",
                      fontWeight: "600",
                      textAlign: "center",
                      color: "#333",
                      padding: "8px",
                      border: "1px solid #ddd",
                      fontSize: "11px",
                    }}
                  >
                    {rowIndex + 1}
                  </td>
                  <td
                    style={{
                      backgroundColor: "#e3f2fd",
                      fontWeight: "600",
                      textAlign: "left",
                      color: "#1976D2",
                      padding: "8px 12px",
                      border: "1px solid #ddd",
                      fontSize: "11px",
                    }}
                    title={plant.plant_name || "Unknown Plant"}
                  >
                    {plant.plant_name || "Unknown Plant"}
                  </td>
                  {processes.map((process, colIndex) => {
                    const cellData = getCellData(plant.plant_name, process);

                    return (
                      <td
                        key={colIndex}
                        style={{
                          padding: "8px",
                          border: "1px solid #ddd",
                          textAlign: "left",
                          fontSize: "10px",
                          backgroundColor:
                            rowIndex % 2 === 1 ? "#f9f9f9" : "#fff",
                          verticalAlign: "top",
                          minWidth: process === "Fire" ? "220px" : "180px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "4px",
                          }}
                        >
                          <div
                            style={{
                              fontWeight: "600",
                              color:
                                cellData.process === "APPROVED" ||
                                cellData.process.includes("Received") ||
                                cellData.process.includes("NOC Received")
                                  ? "#4caf50"
                                  : cellData.process === "PENDING" ||
                                      cellData.process.includes("Submit") ||
                                      cellData.process.includes("Application")
                                    ? "#ff9800"
                                    : cellData.process === "-"
                                      ? "#999"
                                      : "#1976d2",
                            }}
                          >
                            {cellData.process}
                          </div>
                          {cellData.date && (
                            <div
                              style={{
                                fontSize: "9px",
                                color: "#666",
                                fontStyle: "italic",
                              }}
                            >
                              📅 {formatDate(cellData.date)}
                            </div>
                          )}
                          {cellData.comments && (
                            <div
                              style={{
                                fontSize: "9px",
                                color: "#555",
                                marginTop: "2px",
                                lineHeight: "1.3",
                              }}
                              title={cellData.comments}
                            >
                              💬 {cellData.comments}
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderSecondTable = (title) => (
    <div
      style={{
        marginBottom: "15px",
        flex: "0 0 auto", // Don't allow this to grow or shrink
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "6px",
        }}
      >
        <h3
          style={{
            margin: "0",
            color: "#333",
            fontSize: "14px",
            fontWeight: "bold",
          }}
        >
          {title}
        </h3>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <CompactSearchBar2
            searchTerm={searchTerm2}
            setSearchTerm={setSearchTerm2}
            showSearch={showSearch2}
            setShowSearch={setShowSearch2}
            placeholder="Search plants..."
            resultCount={filteredPlants2.length}
            totalCount={plants.length}
          />
          <button
            onClick={downloadSecondTableAsExcel}
            style={{
              backgroundColor: "#4caf50",
              color: "white",
              border: "none",
              padding: "8px 16px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              transition: "background-color 0.3s",
              width: "120px",
              justifyContent: "center",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.backgroundColor = "#45a049")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.backgroundColor = "#4caf50")
            }
          >
            <span>⬇️</span>
            <span>Download</span>
          </button>
        </div>
      </div>

      <div
        style={{
          height: "300px", // Fixed height
          overflowX: "auto",
          overflowY: "auto",
          backgroundColor: "#fff",
          border: "1px solid #ddd",
          borderRadius: "8px",
          position: "relative",
        }}
      >
        <table
          style={{
            borderCollapse: "collapse",
            backgroundColor: "#fff",
            fontSize: "11px",
            width: "100%",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  backgroundColor: "#2196F3",
                  color: "white",
                  padding: "10px 8px",
                  textAlign: "center",
                  fontWeight: "bold",
                  border: "1px solid #ddd",
                  fontSize: "12px",
                  minWidth: "60px",
                  position: "sticky",
                  top: 0,
                  left: 0,
                  zIndex: 20,
                }}
              >
                S.No
              </th>
              <th
                style={{
                  backgroundColor: "#2196F3",
                  color: "white",
                  padding: "10px 12px",
                  textAlign: "left",
                  fontWeight: "bold",
                  border: "1px solid #ddd",
                  fontSize: "12px",
                  minWidth: "200px",
                  position: "sticky",
                  top: 0,
                  left: "60px",
                  zIndex: 20,
                }}
              >
                PLANTS
              </th>
              {processes.map((process, index) => {
                const colors = processColors[process] || {
                  gradient: "#2196F3",
                  textColor: "white",
                };
                return (
                  <th
                    key={index}
                    style={{
                      background: colors.gradient,
                      color: colors.textColor,
                      padding: "10px 12px",
                      textAlign: "center",
                      fontWeight: "bold",
                      border: "1px solid #ddd",
                      fontSize: "12px",
                      minWidth: process === "Fire" ? "700px" : "300px",
                      position: "sticky",
                      top: 0,
                      zIndex: 10,
                    }}
                  >
                    {process}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredPlants2.length === 0 ? (
              <tr>
                <td
                  colSpan={processes.length + 2}
                  style={{
                    textAlign: "center",
                    padding: "20px",
                    color: "#999",
                    fontStyle: "italic",
                  }}
                >
                  {searchTerm2
                    ? `No plants found matching "${searchTerm2}"`
                    : "No plants available"}
                </td>
              </tr>
            ) : (
              filteredPlants2.map((plant, rowIndex) => (
                <tr
                  key={rowIndex}
                  style={{
                    transition: "background-color 0.3s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.backgroundColor = "#f0f7ff")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.backgroundColor = "transparent")
                  }
                >
                  <td
                    style={{
                      backgroundColor: "#f5f5f5",
                      fontWeight: "600",
                      textAlign: "center",
                      color: "#333",
                      padding: "8px",
                      border: "1px solid #ddd",
                      fontSize: "11px",
                      position: "sticky",
                      left: 0,
                      zIndex: 5,
                    }}
                  >
                    {rowIndex + 1}
                  </td>
                  <td
                    style={{
                      backgroundColor: "#e3f2fd",
                      fontWeight: "600",
                      textAlign: "left",
                      color: "#1976D2",
                      padding: "8px 12px",
                      border: "1px solid #ddd",
                      fontSize: "11px",
                      position: "sticky",
                      left: "60px",
                      zIndex: 5,
                    }}
                    title={plant.plant_name || "Unknown Plant"}
                  >
                    {plant.plant_name || "Unknown Plant"}
                  </td>
                  {processes.map((process, colIndex) => {
                    const stepsWithStatus = getProcessStepsWithStatus(
                      plant.plant_name,
                      process,
                    );

                    return (
                      <td
                        key={colIndex}
                        style={{
                          padding: "8px",
                          border: "1px solid #ddd",
                          textAlign: "left",
                          fontSize: "10px",
                          backgroundColor:
                            rowIndex % 2 === 1 ? "#f9f9f9" : "#fff",
                          verticalAlign: "top",
                          minWidth: process === "Fire" ? "700px" : "300px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            overflowX: "auto",
                            overflowY: "hidden",
                            paddingBottom: "4px",
                            maxWidth: "100%",
                          }}
                        >
                          {stepsWithStatus.length > 0 ? (
                            stepsWithStatus.map((step, stepIndex) => (
                              <div
                                key={stepIndex}
                                style={{
                                  minWidth: "140px",
                                  maxWidth: "140px",
                                  padding: "8px",
                                  border: `2px solid ${step.status === "COMPLETED" ? "#4caf50" : "#ff9800"}`,
                                  borderRadius: "6px",
                                  backgroundColor:
                                    step.status === "COMPLETED"
                                      ? "#e8f5e9"
                                      : "#fff3e0",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "4px",
                                }}
                              >
                                <div
                                  style={{
                                    fontWeight: "700",
                                    fontSize: "10px",
                                    color:
                                      step.status === "COMPLETED"
                                        ? "#2e7d32"
                                        : "#e65100",
                                    marginBottom: "4px",
                                    wordWrap: "break-word",
                                  }}
                                >
                                  {step.stepName}
                                </div>
                                <div
                                  style={{
                                    fontSize: "8px",
                                    fontWeight: "600",
                                    padding: "2px 6px",
                                    borderRadius: "3px",
                                    backgroundColor:
                                      step.status === "COMPLETED"
                                        ? "#4caf50"
                                        : "#ff9800",
                                    color: "white",
                                    textAlign: "center",
                                    marginBottom: "4px",
                                  }}
                                >
                                  {step.status}
                                </div>
                                {step.status === "COMPLETED" && (
                                  <>
                                    {step.date && (
                                      <div
                                        style={{
                                          fontSize: "8px",
                                          color: "#555",
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "4px",
                                          marginBottom: "4px",
                                        }}
                                      >
                                        <span>📅</span>
                                        <span>{formatDate(step.date)}</span>
                                        {step.duration !== null && (
                                          <span
                                            style={{
                                              fontSize: "9px",
                                              fontWeight: "700",
                                              color: "#1565c0",
                                              backgroundColor: "#e3f2fd",
                                              padding: "2px 6px",
                                              borderRadius: "3px",
                                              border: "1px solid #90caf9",
                                              marginLeft: "4px",
                                            }}
                                          >
                                            ⏱️ {step.duration}d
                                          </span>
                                        )}
                                      </div>
                                    )}
                                    {step.comments && (
                                      <div
                                        style={{
                                          fontSize: "8px",
                                          color: "#555",
                                          marginTop: "2px",
                                          lineHeight: "1.3",
                                          wordWrap: "break-word",
                                          maxHeight: "40px",
                                          overflow: "hidden",
                                        }}
                                        title={step.comments}
                                      >
                                        💬 {step.comments}
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            ))
                          ) : (
                            <div
                              style={{
                                color: "#999",
                                fontStyle: "italic",
                                padding: "8px",
                              }}
                            >
                              No steps available
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderThirdTable = (title) => (
    <div
      style={{
        marginBottom: "15px",
        flex: "0 0 auto", // Don't allow this to grow or shrink
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "6px",
        }}
      >
        <h3
          style={{
            margin: "0",
            color: "#333",
            fontSize: "14px",
            fontWeight: "bold",
          }}
        >
          {title}
        </h3>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <CompactSearchBar3
            searchTerm={searchTerm3}
            setSearchTerm={setSearchTerm3}
            showSearch={showSearch3}
            setShowSearch={setShowSearch3}
            placeholder="Search completed plants..."
            resultCount={filteredPlants3.length}
            totalCount={completedPlants.length}
          />
          <button
            onClick={downloadThirdTableAsExcel}
            style={{
              backgroundColor: "#4caf50",
              color: "white",
              border: "none",
              padding: "8px 16px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              transition: "background-color 0.3s",
              width: "120px",
              justifyContent: "center",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.backgroundColor = "#45a049")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.backgroundColor = "#4caf50")
            }
          >
            <span>⬇️</span>
            <span>Download</span>
          </button>
        </div>
      </div>

      <div
        style={{
          height: "150px", // Fixed height
          marginBottom: "0px",
          overflowX: "auto",
          overflowY: "auto",
          backgroundColor: "#fff",
          border: "1px solid #ddd",
          borderRadius: "8px",
          position: "relative",
        }}
      >
        <table
          style={{
            borderCollapse: "collapse",
            backgroundColor: "#fff",
            fontSize: "11px",
            width: "100%",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  backgroundColor: "#2196F3",
                  color: "white",
                  padding: "10px 8px",
                  textAlign: "center",
                  fontWeight: "bold",
                  border: "1px solid #ddd",
                  fontSize: "12px",
                  minWidth: "60px",
                  position: "sticky",
                  top: 0,
                  zIndex: 10,
                }}
              >
                S.No
              </th>
              <th
                style={{
                  backgroundColor: "#2196F3",
                  color: "white",
                  padding: "10px 12px",
                  textAlign: "left",
                  fontWeight: "bold",
                  border: "1px solid #ddd",
                  fontSize: "12px",
                  minWidth: "200px",
                  position: "sticky",
                  top: 0,
                  zIndex: 10,
                }}
              >
                PLANTS
              </th>
              {processes.map((process, index) => {
                const colors = processColors[process] || {
                  gradient: "#2196F3",
                  textColor: "white",
                };
                return (
                  <th
                    key={index}
                    style={{
                      background: colors.gradient,
                      color: colors.textColor,
                      padding: "10px 12px",
                      textAlign: "center",
                      fontWeight: "bold",
                      border: "1px solid #ddd",
                      fontSize: "12px",
                      minWidth: process === "Fire" ? "220px" : "180px",
                      position: "sticky",
                      top: 0,
                      zIndex: 10,
                    }}
                  >
                    {process}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredPlants3.length === 0 ? (
              <tr>
                <td
                  colSpan={processes.length + 2}
                  style={{
                    textAlign: "center",
                    padding: "20px",
                    color: "#999",
                    fontStyle: "italic",
                  }}
                >
                  {searchTerm3
                    ? `No completed plants found matching "${searchTerm3}"`
                    : "No completed plants available"}
                </td>
              </tr>
            ) : (
              filteredPlants3.map((plant, rowIndex) => (
                <tr
                  key={rowIndex}
                  style={{
                    transition: "background-color 0.3s",
                    backgroundColor: "#f0fff4",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.backgroundColor = "#e0f7e9")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.backgroundColor = "#f0fff4")
                  }
                >
                  <td
                    style={{
                      backgroundColor: "#e8f5e9",
                      fontWeight: "600",
                      textAlign: "center",
                      color: "#2e7d32",
                      padding: "8px",
                      border: "1px solid #ddd",
                      fontSize: "11px",
                    }}
                  >
                    {rowIndex + 1}
                  </td>
                  <td
                    style={{
                      backgroundColor: "#c8e6c9",
                      fontWeight: "600",
                      textAlign: "left",
                      color: "#1b5e20",
                      padding: "8px 12px",
                      border: "1px solid #ddd",
                      fontSize: "11px",
                    }}
                    title={plant.plant_name || "Unknown Plant"}
                  >
                    {plant.plant_name || "Unknown Plant"}
                  </td>
                  {processes.map((process, colIndex) => {
                    const cellData = getCompletedPlantCellData(
                      plant.plant_name,
                      process,
                    );

                    return (
                      <td
                        key={colIndex}
                        style={{
                          padding: "8px",
                          border: "1px solid #ddd",
                          textAlign: "center",
                          fontSize: "10px",
                          backgroundColor:
                            rowIndex % 2 === 1 ? "#f1f8e9" : "#f0fff4",
                          verticalAlign: "middle",
                          minWidth: process === "Fire" ? "220px" : "180px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "4px",
                            alignItems: "center",
                          }}
                        >
                          <div
                            style={{
                              fontWeight: "bold",
                              color: "#2e7d32",
                              fontSize: "11px",
                              backgroundColor: "#e8f5e9",
                              padding: "6px 12px",
                              borderRadius: "4px",
                              border: "2px solid #4caf50",
                            }}
                          >
                            ✅ {cellData.process}
                          </div>
                          {cellData.comments && (
                            <div
                              style={{
                                fontSize: "9px",
                                color: "#555",
                                marginTop: "2px",
                                fontStyle: "italic",
                              }}
                              title={cellData.comments}
                            >
                              {cellData.comments}
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const assignedProcessToName = {
    POLLUTION: "Pollution Control Board",
    AIRPORT: "Airport Authority",
    FIRE: "Fire",
    GHMC: "HMDA/GHMC",
    HMDA: "HMDA/GHMC",
    WATER: "Water",
    RERA: "RERA",
  };

  const selectedUserProcesses = (() => {
    if (!selectedAssignedUser) return processes;

    // Get ALL records for this user
    const userRecords = pcbEmailData.filter(
      (item) =>
        item.ASSIGNED_USRS &&
        item.ASSIGNED_USRS.trim().toLowerCase() ===
          selectedAssignedUser.trim().toLowerCase(),
    );

    if (userRecords.length === 0) return processes;

    // Collect all assigned process keys from every record
    const allKeys = new Set();
    userRecords.forEach((record) => {
      const assignedRaw = record.ASSIGNED_PROCESS || "";
      assignedRaw
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
        .forEach((key) => allKeys.add(key));
    });

    // Convert keys to display names
    const mapped = Array.from(allKeys)
      .map((key) => assignedProcessToName[key])
      .filter(Boolean);

    return [...new Set(mapped)]; // ensure unique display names
  })();

  // ✅ UPDATED: 4th Table — same cell layout as 1st table, only shows user's assigned processes
  //   const renderFourthTable = (title) => (
  //     <div
  //       style={{
  //         marginBottom: "15px",
  //         flex: "0 0 auto",
  //       }}
  //     >
  //       <div
  //         style={{
  //           display: "flex",
  //           justifyContent: "space-between",
  //           alignItems: "center",
  //           marginBottom: "6px",
  //         }}
  //       >
  //         <h3
  //           style={{
  //             margin: "0",
  //             color: "#333",
  //             fontSize: "14px",
  //             fontWeight: "bold",
  //           }}
  //         >
  //           {title}
  //         </h3>
  //         <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
  //           {selectedAssignedUser && (
  //             <>
  //               <CompactSearchBar4
  //                 searchTerm={searchTerm4}
  //                 setSearchTerm={setSearchTerm4}
  //                 showSearch={showSearch4}
  //                 setShowSearch={setShowSearch4}
  //                 placeholder="Search plants..."
  //                 resultCount={filteredUserWisePlants.length}
  //                 totalCount={userWisePlants.length}
  //               />
  //               <button
  //                 onClick={downloadFourthTableAsExcel}
  //                 style={{
  //                   backgroundColor: "#4caf50",
  //                   color: "white",
  //                   border: "none",
  //                   padding: "8px 16px",
  //                   borderRadius: "6px",
  //                   fontSize: "12px",
  //                   fontWeight: "600",
  //                   cursor: "pointer",
  //                   display: "flex",
  //                   alignItems: "center",
  //                   gap: "6px",
  //                   transition: "background-color 0.3s",
  //                   width: "120px",
  //                   justifyContent: "center",
  //                 }}
  //                 onMouseEnter={(e) =>
  //                   (e.currentTarget.style.backgroundColor = "#45a049")
  //                 }
  //                 onMouseLeave={(e) =>
  //                   (e.currentTarget.style.backgroundColor = "#4caf50")
  //                 }
  //               >
  //                 <span>⬇️</span>
  //                 <span>Download</span>
  //               </button>
  //             </>
  //           )}
  //         </div>
  //       </div>

  //       {/* Assigned User Dropdown */}
  //       <div
  //         style={{
  //           display: "flex",
  //           alignItems: "center",
  //           gap: "12px",
  //           marginBottom: "10px",
  //           padding: "10px 14px",
  //           backgroundColor: "#f0f4ff",
  //           border: "1px solid #c5d0f5",
  //           borderRadius: "8px",
  //           flexWrap: "wrap",
  //         }}
  //       >
  //         <label
  //           style={{
  //             fontSize: "13px",
  //             fontWeight: "600",
  //             color: "#3949ab",
  //             whiteSpace: "nowrap",
  //           }}
  //         >
  //           👤 Select Assigned User:
  //         </label>
  //         <select
  //           value={selectedAssignedUser}
  //           onChange={(e) => {
  //             setSelectedAssignedUser(e.target.value);
  //             setSearchTerm4("");
  //           }}
  //           style={{
  //             padding: "7px 14px",
  //             border: "1.5px solid #7986cb",
  //             borderRadius: "6px",
  //             fontSize: "13px",
  //             fontWeight: "500",
  //             color: "#1a237e",
  //             backgroundColor: "white",
  //             cursor: "pointer",
  //             minWidth: "220px",
  //             outline: "none",
  //             boxShadow: "0 1px 4px rgba(63,81,181,0.08)",
  //           }}
  //         >
  //           <option value="">-- Select a User --</option>
  //           {assignedUsersList.map((user, idx) => (
  //             <option key={idx} value={user}>
  //               {user}
  //             </option>
  //           ))}
  //         </select>

  //         {selectedAssignedUser && (
  //           <div
  //             style={{
  //               display: "flex",
  //               alignItems: "center",
  //               gap: "8px",
  //               marginLeft: "auto",
  //             }}
  //           >
  //             <span
  //               style={{
  //                 padding: "4px 12px",
  //                 backgroundColor: "#e8eaf6",
  //                 border: "1px solid #9fa8da",
  //                 borderRadius: "12px",
  //                 fontSize: "12px",
  //                 color: "#3949ab",
  //                 fontWeight: "600",
  //               }}
  //             >
  //               {userWisePlants.length} plant
  //               {userWisePlants.length !== 1 ? "s" : ""} assigned
  //             </span>
  //             <button
  //               onClick={() => {
  //                 setSelectedAssignedUser("");
  //                 setSearchTerm4("");
  //               }}
  //               style={{
  //                 background: "none",
  //                 border: "1px solid #ef9a9a",
  //                 borderRadius: "4px",
  //                 color: "#c62828",
  //                 cursor: "pointer",
  //                 fontSize: "11px",
  //                 padding: "3px 8px",
  //                 fontWeight: "500",
  //               }}
  //             >
  //               ✕ Clear
  //             </button>
  //           </div>
  //         )}
  //       </div>

  //       {/* ✅ Table — same simple cell layout as Table 1, using getCellData */}
  //       <div
  //         style={{
  //           height: "300px",
  //           overflowX: "auto",
  //           overflowY: "auto",
  //           backgroundColor: "#fff",
  //           border: "1px solid #ddd",
  //           borderRadius: "8px",
  //           position: "relative",
  //         }}
  //       >
  //         <table
  //           style={{
  //             borderCollapse: "collapse",
  //             backgroundColor: "#fff",
  //             fontSize: "11px",
  //             width: "100%",
  //           }}
  //         >
  //           <thead>
  //             <tr>
  //               <th
  //                 style={{
  //                   backgroundColor: "#5c6bc0",
  //                   color: "white",
  //                   padding: "10px 8px",
  //                   textAlign: "center",
  //                   fontWeight: "bold",
  //                   border: "1px solid #ddd",
  //                   fontSize: "12px",
  //                   minWidth: "60px",
  //                   position: "sticky",
  //                   top: 0,
  //                   left: 0,
  //                   zIndex: 20,
  //                 }}
  //               >
  //                 S.No
  //               </th>
  //               <th
  //                 style={{
  //                   backgroundColor: "#5c6bc0",
  //                   color: "white",
  //                   padding: "10px 12px",
  //                   textAlign: "left",
  //                   fontWeight: "bold",
  //                   border: "1px solid #ddd",
  //                   fontSize: "12px",
  //                   minWidth: "200px",
  //                   position: "sticky",
  //                   top: 0,
  //                   left: "60px",
  //                   zIndex: 20,
  //                 }}
  //               >
  //                 PLANTS
  //               </th>
  //               {selectedUserProcesses.map((process, index) => {
  //                 const colors = processColors[process] || {
  //                   gradient: "#5c6bc0",
  //                   textColor: "white",
  //                 };
  //                 return (
  //                   <th
  //                     key={index}
  //                     style={{
  //                       background: colors.gradient,
  //                       color: colors.textColor,
  //                       padding: "10px 12px",
  //                       textAlign: "center",
  //                       fontWeight: "bold",
  //                       border: "1px solid #ddd",
  //                       fontSize: "12px",
  //                       minWidth: process === "Fire" ? "220px" : "180px",
  //                       position: "sticky",
  //                       top: 0,
  //                       zIndex: 10,
  //                     }}
  //                   >
  //                     {process}
  //                   </th>
  //                 );
  //               })}
  //             </tr>
  //           </thead>
  //           <tbody>
  //             {!selectedAssignedUser ? (
  //               <tr>
  //                 <td
  //                   colSpan={selectedUserProcesses.length + 2}
  //                   style={{
  //                     textAlign: "center",
  //                     padding: "40px 20px",
  //                     color: "#9e9e9e",
  //                     fontStyle: "italic",
  //                     fontSize: "13px",
  //                   }}
  //                 >
  //                   👤 Select an assigned user from the dropdown above to view
  //                   their process details
  //                 </td>
  //               </tr>
  //             ) : filteredUserWisePlants.length === 0 ? (
  //               <tr>
  //                 <td
  //                   colSpan={selectedUserProcesses.length + 2}
  //                   style={{
  //                     textAlign: "center",
  //                     padding: "30px",
  //                     color: "#999",
  //                     fontStyle: "italic",
  //                   }}
  //                 >
  //                   {searchTerm4
  //                     ? `No plants found matching "${searchTerm4}"`
  //                     : `No plants assigned to "${selectedAssignedUser}"`}
  //                 </td>
  //               </tr>
  //             ) : (
  //               filteredUserWisePlants.map((plant, rowIndex) => (
  //                 <tr
  //                   key={rowIndex}
  //                   style={{ transition: "background-color 0.3s" }}
  //                   onMouseEnter={(e) =>
  //                     (e.currentTarget.style.backgroundColor = "#ede7f6")
  //                   }
  //                   onMouseLeave={(e) =>
  //                     (e.currentTarget.style.backgroundColor = "transparent")
  //                   }
  //                 >
  //                   {/* S.No — sticky */}
  //                   <td
  //                     style={{
  //                       backgroundColor: "#ede7f6",
  //                       fontWeight: "600",
  //                       textAlign: "center",
  //                       color: "#4527a0",
  //                       padding: "8px",
  //                       border: "1px solid #ddd",
  //                       fontSize: "11px",
  //                       position: "sticky",
  //                       left: 0,
  //                       zIndex: 5,
  //                     }}
  //                   >
  //                     {rowIndex + 1}
  //                   </td>
  //                   {/* Plant name — sticky */}
  //                   <td
  //                     style={{
  //                       backgroundColor: "#d1c4e9",
  //                       fontWeight: "600",
  //                       textAlign: "left",
  //                       color: "#4527a0",
  //                       padding: "8px 12px",
  //                       border: "1px solid #ddd",
  //                       fontSize: "11px",
  //                       position: "sticky",
  //                       left: "60px",
  //                       zIndex: 5,
  //                     }}
  //                     title={plant.plant_name || "Unknown Plant"}
  //                   >
  //                     {plant.plant_name || "Unknown Plant"}
  //                   </td>
  //                   {/* ✅ One simple cell per process — same as Table 1 using getCellData */}
  //                   {selectedUserProcesses.map((process, colIndex) => {
  //                     // const cellData = getCellData(plant.plant_name, process);
  //                     const cellData = getUserSpecificCellData(plant.plant_name, process, selectedAssignedUser);
  //                     return (
  //                       <td
  //                         key={colIndex}
  //                         style={{
  //                           padding: "8px",
  //                           border: "1px solid #ddd",
  //                           textAlign: "left",
  //                           fontSize: "10px",
  //                           backgroundColor:
  //                             rowIndex % 2 === 1 ? "#f3e5f5" : "#fafafa",
  //                           verticalAlign: "top",
  //                           minWidth: process === "Fire" ? "220px" : "180px",
  //                         }}
  //                       >
  //                         <div
  //                           style={{
  //                             display: "flex",
  //                             flexDirection: "column",
  //                             gap: "4px",
  //                           }}
  //                         >
  //                           <div
  //                             style={{
  //                               fontWeight: "600",
  //                               color:
  //                                 cellData.process === "APPROVED" ||
  //                                 cellData.process.includes("Received") ||
  //                                 cellData.process.includes("NOC Received")
  //                                   ? "#4caf50"
  //                                   : cellData.process === "PENDING" ||
  //                                       cellData.process.includes("Submit") ||
  //                                       cellData.process.includes("Application")
  //                                     ? "#ff9800"
  //                                     : cellData.process === "-"
  //                                       ? "#999"
  //                                       : "#4527a0",
  //                             }}
  //                           >
  //                             {cellData.process}
  //                           </div>
  //                           {cellData.date && (
  //                             <div
  //                               style={{
  //                                 fontSize: "9px",
  //                                 color: "#666",
  //                                 fontStyle: "italic",
  //                               }}
  //                             >
  //                               📅 {formatDate(cellData.date)}
  //                             </div>
  //                           )}
  //                           {cellData.comments && (
  //                             <div
  //                               style={{
  //                                 fontSize: "9px",
  //                                 color: "#555",
  //                                 marginTop: "2px",
  //                                 lineHeight: "1.3",
  //                               }}
  //                               title={cellData.comments}
  //                             >
  //                               💬 {cellData.comments}
  //                             </div>
  //                           )}
  //                         </div>
  //                       </td>
  //                     );
  //                   })}
  //                 </tr>
  //               ))
  //             )}
  //           </tbody>
  //         </table>
  //       </div>
  //     </div>
  //   );

  const renderFourthTable = (title) => (
    <div style={{ marginBottom: "15px", flex: "0 0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "6px",
        }}
      >
        <h3
          style={{
            margin: "0",
            color: "#333",
            fontSize: "14px",
            fontWeight: "bold",
          }}
        >
          {title}
        </h3>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {/* ✅ Search and Download are now always visible */}
          <CompactSearchBar4
            searchTerm={searchTerm4}
            setSearchTerm={setSearchTerm4}
            showSearch={showSearch4}
            setShowSearch={setShowSearch4}
            placeholder="Search plants..."
            resultCount={filteredUserWisePlants.length}
            totalCount={
              selectedAssignedUser ? userWisePlants.length : plants.length
            }
          />
          <button
            onClick={downloadFourthTableAsExcel}
            style={{
              backgroundColor: "#4caf50",
              color: "white",
              border: "none",
              padding: "8px 16px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              width: "120px",
              justifyContent: "center",
            }}
          >
            <span>⬇️</span> <span>Download</span>
          </button>
        </div>
      </div>

      {/* Assigned User Dropdown */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          marginBottom: "10px",
          padding: "10px 14px",
          backgroundColor: "#f0f4ff",
          border: "1px solid #c5d0f5",
          borderRadius: "8px",
        }}
      >
        <label
          style={{ fontSize: "13px", fontWeight: "600", color: "#3949ab" }}
        >
          👤 Filter by Assigned User:
        </label>
        <select
          value={selectedAssignedUser}
          onChange={(e) => {
            setSelectedAssignedUser(e.target.value);
            setSearchTerm4("");
          }}
          style={{
            padding: "7px 14px",
            border: "1.5px solid #7986cb",
            borderRadius: "6px",
            fontSize: "13px",
            backgroundColor: "white",
            minWidth: "220px",
          }}
        >
          <option value="">-- All Processes / All Users --</option>
          {assignedUsersList.map((user, idx) => (
            <option key={idx} value={user}>
              {user}
            </option>
          ))}
        </select>
      </div>

      <div
        style={{
          height: "350px",
          overflowX: "auto",
          overflowY: "auto",
          backgroundColor: "#fff",
          border: "1px solid #ddd",
          borderRadius: "8px",
          position: "relative",
          paddingBottom: "15px",
        }}
      >
        <table
          style={{
            borderCollapse: "collapse",
            backgroundColor: "#fff",
            fontSize: "11px",
            width: "100%",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  backgroundColor: "#5c6bc0",
                  color: "white",
                  padding: "10px 8px",
                  textAlign: "center",
                  position: "sticky",
                  top: 0,
                  left: 0,
                  zIndex: 20,
                  minWidth: "60px",
                }}
              >
                S.No
              </th>
              <th
                style={{
                  backgroundColor: "#5c6bc0",
                  color: "white",
                  padding: "10px 12px",
                  textAlign: "left",
                  position: "sticky",
                  top: 0,
                  left: "60px",
                  zIndex: 20,
                  minWidth: "200px",
                }}
              >
                PLANTS
              </th>
              {selectedUserProcesses.map((process, index) => (
                <th
                  key={index}
                  style={{
                    background: (
                      processColors[process] || { gradient: "#5c6bc0" }
                    ).gradient,
                    color: "white",
                    padding: "10px 12px",
                    textAlign: "center",
                    border: "1px solid #ddd",
                    fontSize: "12px",
                    minWidth: "200px",
                    position: "sticky",
                    top: 0,
                    zIndex: 10,
                  }}
                >
                  {process}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredUserWisePlants.map((plant, rowIndex) => (
              <tr
                key={rowIndex}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = "#ede7f6")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = "transparent")
                }
              >
                <td
                  style={{
                    backgroundColor: "#ede7f6",
                    fontWeight: "600",
                    textAlign: "center",
                    color: "#4527a0",
                    padding: "8px",
                    border: "1px solid #ddd",
                    position: "sticky",
                    left: 0,
                    zIndex: 5,
                  }}
                >
                  {rowIndex + 1}
                </td>
                <td
                  style={{
                    backgroundColor: "#d1c4e9",
                    fontWeight: "600",
                    textAlign: "left",
                    color: "#4527a0",
                    padding: "8px 12px",
                    border: "1px solid #ddd",
                    position: "sticky",
                    left: "60px",
                    zIndex: 5,
                  }}
                >
                  {plant.plant_name}
                </td>

                {selectedUserProcesses.map((process, colIndex) => {
                  // ✅ Use user-specific data if user is selected, otherwise use general data
                //   const cellData = selectedAssignedUser
                //     ? getUserSpecificCellData(
                //         plant.plant_name,
                //         process,
                //         selectedAssignedUser,
                //       )
                //     : getCellData(plant.plant_name, process); // This shows latest update

                //   // ✅ Extract user name from raw status data for this specific plant/process
                //   const rawKey = processToRawKey[process];
                //   const rawRecord = rawStatusData[rawKey]?.find(
                //     (r) =>
                //       (r.plant || r.LOC || r.loc) === plant.plant_name &&
                //       (r.PROCESS === process || r.process === process),
                //   );
                //   const assignedTo =
                //     rawRecord?.assigned_usr ||
                //     rawRecord?.ASSIGNED_USR ||
                //     "Unassigned";

                 // ✅ 1. Get the status data (Same logic as before)
                  const cellData = selectedAssignedUser
                    ? getUserSpecificCellData(plant.plant_name, process, selectedAssignedUser)
                    : getCellData(plant.plant_name, process);

                  // ✅ 2. CORRECTED USER LOOKUP: Search the main reportData store
                  const dataKey = processToDataKey[process]; 
                  const plantRecords = reportData[dataKey]?.filter(
                    (r) => (r.LOC || r.loc || r.plant) === plant.plant_name
                  ) || [];

                  // Find the first record in this category that has a user name
                  const recordWithUser = plantRecords.find(
                    (r) => r.ASSIGNED_USR || r.assigned_usr || r.ASSIGNED_USER || r.assigned_user
                  );

                  const assignedTo = recordWithUser 
                    ? (recordWithUser.ASSIGNED_USR || recordWithUser.assigned_usr || recordWithUser.ASSIGNED_USER || recordWithUser.assigned_user)
                    : "Unassigned";


                  return (
                    <td
                      key={colIndex}
                      style={{
                        padding: "8px",
                        border: "1px solid #ddd",
                        fontSize: "10px",
                        backgroundColor:
                          rowIndex % 2 === 1 ? "#f3e5f5" : "#fafafa",
                        verticalAlign: "top",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "4px",
                        }}
                      >
                        <div style={{ fontWeight: "700", color: "#4527a0" }}>
                          {cellData.process}
                        </div>
                        {/* ✅ Show Assigned User Badge if no specific filter is active */}
                        {!selectedAssignedUser && cellData.process !== "-" && (
                          <div
                            style={{
                              fontSize: "9px",
                              background: "#e8eaf6",
                              padding: "2px 4px",
                              borderRadius: "4px",
                              color: "#3f51b5",
                              fontWeight: "bold",
                            }}
                          >
                            👤 {assignedTo}
                          </div>
                        )}
                        {cellData.date && (
                          <div style={{ fontSize: "9px", color: "#666" }}>
                            📅 {formatDate(cellData.date)}
                          </div>
                        )}
                        {cellData.comments && (
                          <div style={{ fontSize: "9px", color: "#555" }}>
                            💬 {cellData.comments}
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#666",
          }}
        >
          Loading plants and report data...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#d32f2f",
            fontWeight: "600",
          }}
        >
          Error: {error}
        </div>
        <div
          style={{
            textAlign: "center",
            padding: "10px",
            fontSize: "14px",
            color: "#999",
          }}
        >
          Please check the console for more details.
        </div>
      </div>
    );
  }

  if (plants.length === 0) {
    return (
      <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#d32f2f",
            fontWeight: "600",
          }}
        >
          No plants found
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: "10px",
        fontFamily: "Arial, sans-serif",
        backgroundColor: "#e0e0e0",
        minHeight: "100vh",
        maxHeight: "100vh",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <h2
        style={{
          margin: "0 0 10px 0",
          color: "#333",
          fontSize: "18px",
          fontWeight: "bold",
          flexShrink: 0,
        }}
      >
        {/* Page Title */}
      </h2>

      <div
        style={{
          flex: 1,
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          paddingBottom: "100px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "25px",
            minHeight: "min-content", // Allow content to determine minimum height
          }}
        >
          {renderFirstTable("WORK IN PROGRESS PLANTS")}
          {renderSecondTable("DETAILED PROCESS STEPS")}
          {renderThirdTable("ALL PROCESSES COMPLETED PLANTS")}
          {renderFourthTable("USER WISE PROCESS DETAILS")}
        </div>
      </div>
    </div>
  );
};

export default Report;
