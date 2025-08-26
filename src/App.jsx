import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, collection, onSnapshot, addDoc, setDoc, deleteDoc, getDocs } from 'firebase/firestore';
import { Car, FolderOpen, Plus, FileUp, FileDown, Trash2, Pencil, ScrollText, ChevronDown, ChevronUp, Fuel, Building, HandCoins, Calendar, Info, Users, Gauge, Droplet, Key, Factory, Clipboard, LayoutGrid, FileText } from 'lucide-react';

// Custom Confirmation Modal Component
const ConfirmationModal = ({ message, onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950 bg-opacity-70 backdrop-blur-sm transition-opacity duration-300">
      <div className="bg-gray-800 p-6 rounded-xl shadow-2xl w-full max-w-sm mx-4 transform scale-100 opacity-100 transition-all duration-300">
        <p className="text-lg text-gray-100 font-semibold text-center mb-6">{message}</p>
        <div className="flex justify-center space-x-4">
          <button
            onClick={onConfirm}
            className="py-2 px-6 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition-colors duration-200"
          >
            Delete
          </button>
          <button
            onClick={onCancel}
            className="py-2 px-6 rounded-lg bg-gray-600 hover:bg-gray-700 text-gray-100 font-medium transition-colors duration-200"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

// Document Viewer Modal Component with Download Option
const DocumentModal = ({ title, children, onClose, onDownloadPdf }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950 bg-opacity-70 backdrop-blur-sm p-4 transition-opacity duration-300">
      <div className="bg-gray-800 p-6 rounded-xl shadow-2xl w-full max-w-3xl mx-auto transform scale-100 opacity-100 transition-all duration-300 overflow-y-auto max-h-[95vh]">
        <div className="flex justify-between items-center mb-4 border-b border-gray-700 pb-2">
          <h2 className="text-2xl font-semibold text-gray-100">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-100 transition-colors duration-200">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="document-content text-gray-200">
          {children}
        </div>
        <div className="flex justify-end space-x-4 mt-4">
          <button
            onClick={onDownloadPdf}
            className="py-2 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition-colors duration-200"
          >
            <FileText className="inline-block mr-2 h-5 w-5" />
            Download as PDF
          </button>
          <button
            onClick={onClose}
            className="py-2 px-4 rounded-lg bg-gray-600 hover:bg-gray-700 text-gray-100 font-medium transition-colors duration-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// Main App component
const App = () => {
  // State for application data
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [userId, setUserId] = useState(null);
  const [totalMaintenanceCost, setTotalMaintenanceCost] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const [activeTab, setActiveTab] = useState('addVehicle');

  // State for vehicle form inputs - Expanded to include new sections
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [vin, setVin] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [provider, setProvider] = useState('');
  const [numberOfSeats, setNumberOfSeats] = useState('');
  const [color, setColor] = useState('');
  const [frontTires, setFrontTires] = useState('');
  const [rearTires, setRearTires] = useState('');
  const [fiscalPower, setFiscalPower] = useState('');
  const [weight, setWeight] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [fuelProvider, setFuelProvider] = useState('');
  const [fuelCardNumber, setFuelCardNumber] = useState('');
  const [fuelExemptionCertificate, setFuelExemptionCertificate] = useState('');
  const [insuranceCompany, setInsuranceCompany] = useState('');
  const [insurancePolicy, setInsurancePolicy] = useState('');
  const [insuranceStartDate, setInsuranceStartDate] = useState('');
  const [insuranceEndDate, setInsuranceEndDate] = useState('');
  const [insuranceValue, setInsuranceValue] = useState('');
  const [insuranceType, setInsuranceType] = useState('');
  const [vignetteNumber, setVignetteNumber] = useState('');
  const [vignetteStartDate, setVignetteStartDate] = useState('');
  const [vignetteEndDate, setVignetteEndDate] = useState('');
  const [vignetteValue, setVignetteValue] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [currentVehicleId, setCurrentVehicleId] = useState(null);

  // State for filtering and sorting
  const [sortBy, setSortBy] = useState('make');
  const [filterMake, setFilterMake] = useState('');
  const [expandedVehicleId, setExpandedVehicleId] = useState(null);

  // State for confirmation modal
  const [showModal, setShowModal] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState(null);

  // State for document modal
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [documentTitle, setDocumentTitle] = useState('');
  const [documentContent, setDocumentContent] = useState(null);
  const [documentVehicle, setDocumentVehicle] = useState(null);

  // Firestore and Auth instances
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null);

  // Initialize Firebase and set up authentication
  useEffect(() => {
    try {
      const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
      const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

      if (!firebaseConfig) {
        throw new Error('Firebase configuration not found.');
      }

      const app = initializeApp(firebaseConfig);
      const firestore = getFirestore(app);
      const firebaseAuth = getAuth(app);

      setDb(firestore);
      setAuth(firebaseAuth);

      onAuthStateChanged(firebaseAuth, async (user) => {
        if (user) {
          setUserId(user.uid);
          setIsAuthReady(true);
        } else {
          if (initialAuthToken) {
            await signInWithCustomToken(firebaseAuth, initialAuthToken);
          } else {
            await signInAnonymously(firebaseAuth);
          }
        }
      });
    } catch (err) {
      console.error('Failed to initialize Firebase:', err);
      setError('Failed to initialize the application. Please try again.');
    }
  }, []);

  // Dynamically load the jsPDF library
  useEffect(() => {
    const scriptId = 'jspdf-script';
    // Check if the script is already loaded to prevent multiple appends
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  // Set up real-time data listener for vehicles
  useEffect(() => {
    if (isAuthReady && userId && db) {
      setLoading(true);
      setError(null);
      const userVehiclesRef = collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles`);

      const unsubscribe = onSnapshot(
        userVehiclesRef,
        (snapshot) => {
          const fetchedVehicles = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          const sortedVehicles = [...fetchedVehicles].sort((a, b) => {
            if (sortBy === 'year') {
              return parseInt(a.year) - parseInt(b.year);
            }
            return a.make.localeCompare(b.make);
          });
          setVehicles(sortedVehicles);
          setLoading(false);
          calculateTotalMaintenanceCost(sortedVehicles);
        },
        (err) => {
          console.error('Error fetching vehicles:', err);
          setError('Failed to fetch vehicles. Please try again.');
          setLoading(false);
        }
      );
      return () => unsubscribe();
    }
  }, [isAuthReady, userId, db, sortBy]);

  // Function to calculate the total maintenance cost across all vehicles
  const calculateTotalMaintenanceCost = async (vehicleList) => {
    let total = 0;
    if (!db || !userId) return;
    for (const vehicle of vehicleList) {
      try {
        const maintenanceCollectionRef = collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles/${vehicle.id}/maintenance`);
        const querySnapshot = await getDocs(maintenanceCollectionRef);
        querySnapshot.forEach(doc => {
          total += doc.data().cost || 0;
        });
      } catch (err) {
        console.error(`Error fetching maintenance for vehicle ${vehicle.id}:`, err);
      }
    }
    setTotalMaintenanceCost(total);
  };
  
  // Reset form fields
  const resetForm = () => {
    setMake(''); setModel(''); setYear(''); setVin(''); setLicensePlate('');
    setPurchaseDate(''); setPurchasePrice(''); setProvider('');
    setNumberOfSeats(''); setColor(''); setFrontTires(''); setRearTires('');
    setFiscalPower(''); setWeight(''); setDimensions('');
    setFuelType(''); setFuelProvider(''); setFuelCardNumber(''); setFuelExemptionCertificate('');
    setInsuranceCompany(''); setInsurancePolicy(''); setInsuranceStartDate(''); setInsuranceEndDate(''); setInsuranceValue(''); setInsuranceType('');
    setVignetteNumber(''); setVignetteStartDate(''); setVignetteEndDate(''); setVignetteValue('');
  };

  // Handle form submission for adding or updating a vehicle
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!make || !model || !year) {
      setError('Please fill out all required fields (Make, Model, Year).');
      return;
    }

    try {
      const userVehiclesRef = collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles`);

      const vehicleData = {
        make, model, year, vin, licensePlate,
        purchaseDate, purchasePrice, provider,
        numberOfSeats, color, frontTires, rearTires, fiscalPower, weight, dimensions,
        fuelType, fuelProvider, fuelCardNumber, fuelExemptionCertificate,
        insuranceCompany, insurancePolicy, insuranceStartDate, insuranceEndDate, insuranceValue, insuranceType,
        vignetteNumber, vignetteStartDate, vignetteEndDate, vignetteValue
      };

      if (isEditing && currentVehicleId) {
        const vehicleDocRef = doc(userVehiclesRef, currentVehicleId);
        await setDoc(vehicleDocRef, vehicleData, { merge: true });
        setIsEditing(false);
        setCurrentVehicleId(null);
      } else {
        await addDoc(userVehiclesRef, vehicleData);
      }
      resetForm();
    } catch (err) {
      console.error('Failed to save vehicle:', err);
      setError('Failed to save vehicle. Please try again.');
    }
  };

  // Set up the form for editing a vehicle
  const handleEdit = (vehicle) => {
    setActiveTab('addVehicle');
    setIsEditing(true);
    setCurrentVehicleId(vehicle.id);
    setMake(vehicle.make); setModel(vehicle.model); setYear(vehicle.year);
    setVin(vehicle.vin || ''); setLicensePlate(vehicle.licensePlate || '');
    setPurchaseDate(vehicle.purchaseDate || ''); setPurchasePrice(vehicle.purchasePrice || ''); setProvider(vehicle.provider || '');
    setNumberOfSeats(vehicle.numberOfSeats || ''); setColor(vehicle.color || '');
    setFrontTires(vehicle.frontTires || ''); setRearTires(vehicle.rearTires || '');
    setFiscalPower(vehicle.fiscalPower || ''); setWeight(vehicle.weight || ''); setDimensions(vehicle.dimensions || '');
    setFuelType(vehicle.fuelType || ''); setFuelProvider(vehicle.fuelProvider || ''); setFuelCardNumber(vehicle.fuelCardNumber || ''); setFuelExemptionCertificate(vehicle.fuelExemptionCertificate || '');
    setInsuranceCompany(vehicle.insuranceCompany || ''); setInsurancePolicy(vehicle.insurancePolicy || ''); setInsuranceStartDate(vehicle.insuranceStartDate || ''); setInsuranceEndDate(vehicle.insuranceEndDate || ''); setInsuranceValue(vehicle.insuranceValue || ''); setInsuranceType(vehicle.insuranceType || '');
    setVignetteNumber(vehicle.vignetteNumber || ''); setVignetteStartDate(vehicle.vignetteStartDate || ''); setVignetteEndDate(vehicle.vignetteEndDate || ''); setVignetteValue(vehicle.vignetteValue || '');
    setExpandedVehicleId(null);
  };

  const handleDeleteClick = (vehicleId) => {
    setVehicleToDelete(vehicleId);
    setShowModal(true);
  };

  const confirmDelete = async () => {
    setError(null);
    setShowModal(false);
    if (!vehicleToDelete) return;
    try {
      const userVehiclesRef = collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles`);
      const vehicleDocRef = doc(userVehiclesRef, vehicleToDelete);
      await deleteDoc(vehicleDocRef);
      setVehicleToDelete(null);
    } catch (err) {
      console.error('Failed to delete vehicle:', err);
      setError('Failed to delete vehicle. Please try again.');
    }
  };

  const cancelDelete = () => {
    setShowModal(false);
    setVehicleToDelete(null);
  };

  const toggleExpand = (vehicleId) => {
    setExpandedVehicleId(expandedVehicleId === vehicleId ? null : vehicleId);
  };

  const handleExport = async () => {
    setError(null);
    try {
      const vehiclesWithMaintenance = JSON.parse(JSON.stringify(vehicles));
      for (const vehicle of vehiclesWithMaintenance) {
        const maintenanceCollectionRef = collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles/${vehicle.id}/maintenance`);
        const querySnapshot = await getDocs(maintenanceCollectionRef);
        vehicle.maintenanceRecords = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }
      const dataToExport = { userId: userId, vehicles: vehiclesWithMaintenance };
      const jsonString = JSON.stringify(dataToExport, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `vehicle_data_export_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
      setError('Failed to export data. Please try again.');
    }
  };

  const handleImport = (event) => {
    setError(null);
    setIsImporting(true);
    const file = event.target.files[0];
    if (!file) {
      setIsImporting(false);
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        if (!importedData || !importedData.vehicles || !Array.isArray(importedData.vehicles)) {
          throw new Error('Invalid JSON file format. Expected a "vehicles" array.');
        }

        for (const vehicleData of importedData.vehicles) {
          const vehicleDocRef = await addDoc(collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles`), {
            make: vehicleData.make, model: vehicleData.model, year: vehicleData.year, vin: vehicleData.vin, licensePlate: vehicleData.licensePlate,
            purchaseDate: vehicleData.purchaseDate, purchasePrice: vehicleData.purchasePrice, provider: vehicleData.provider,
            numberOfSeats: vehicleData.numberOfSeats, color: vehicleData.color, frontTires: vehicleData.frontTires, rearTires: vehicleData.rearTires, fiscalPower: vehicleData.fiscalPower, weight: vehicleData.weight, dimensions: vehicleData.dimensions,
            fuelType: vehicleData.fuelType, fuelProvider: vehicleData.fuelProvider, fuelCardNumber: vehicleData.fuelCardNumber, fuelExemptionCertificate: vehicleData.fuelExemptionCertificate,
            insuranceCompany: vehicleData.insuranceCompany, insurancePolicy: vehicleData.insurancePolicy, insuranceStartDate: vehicleData.insuranceStartDate, insuranceEndDate: vehicleData.insuranceEndDate, insuranceValue: vehicleData.insuranceValue, insuranceType: vehicleData.insuranceType,
            vignetteNumber: vehicleData.vignetteNumber, vignetteStartDate: vehicleData.vignetteStartDate, vignetteEndDate: vehicleData.vignetteEndDate, vignetteValue: vehicleData.vignetteValue
          });

          if (vehicleData.maintenanceRecords && Array.isArray(vehicleData.maintenanceRecords)) {
            for (const recordData of vehicleData.maintenanceRecords) {
              await addDoc(collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles/${vehicleDocRef.id}/maintenance`), {
                date: recordData.date, description: recordData.description, cost: recordData.cost
              });
            }
          }
        }
        setIsImporting(false);
        console.log('Data imported successfully!');
      } catch (err) {
        console.error('Import failed:', err);
        setError(`Failed to import data. Please check the file format. Error: ${err.message}`);
        setIsImporting(false);
      }
    };
    reader.readAsText(file);
  };

  const getRemainingDays = (endDateStr) => {
    if (!endDateStr) return null;
    const [year, month, day] = endDateStr.split('-').map(Number);
    const endDate = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  const openDocumentModal = (title, contentComponent, vehicleData) => {
    setDocumentTitle(title);
    setDocumentContent(contentComponent);
    setDocumentVehicle(vehicleData);
    setShowDocumentModal(true);
  };
  
  const handleDownloadPdf = () => {
    // We use window.jspdf to access the library loaded via the script tag.
    if (typeof window.jspdf === 'undefined') {
      console.error("jsPDF library not loaded.");
      return;
    }

    if (!documentVehicle) {
      console.error("No vehicle data available for PDF generation.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    let y = 15; // starting y position
    const margin = 15;
    const lineHeight = 7;
    const sectionSpacing = 12;
    const padding = 5;
    const columnWidth = doc.internal.pageSize.getWidth() / 2;

    // Helper function to add a section with a title and key-value pairs
    const addSection = (title, details) => {
        // Check for new page
        if (y + (Object.keys(details).length * lineHeight) + sectionSpacing > doc.internal.pageSize.getHeight() - margin) {
            doc.addPage();
            y = margin;
        }

        y += sectionSpacing;
        doc.setFontSize(16);
        doc.setTextColor('#1f2937'); // Dark gray for title background
        doc.setFillColor('#6366f1'); // Indigo color for title
        doc.roundedRect(margin, y - padding, doc.internal.pageSize.getWidth() - 2 * margin, 8, 3, 3, 'F');
        doc.setTextColor('#ffffff'); // White for title text
        doc.text(title, margin + 5, y + 1);
        y += lineHeight;

        doc.setFontSize(12);
        doc.setTextColor('#374151'); // Darker gray for text
        doc.setFont('helvetica', 'normal');
        y += padding;

        let leftColumnY = y;
        let rightColumnY = y;
        
        Object.entries(details).forEach(([key, value], index) => {
            const displayValue = String(value || 'N/A');
            const isLeftColumn = index % 2 === 0;

            if (isLeftColumn) {
                doc.setFont('helvetica', 'bold');
                doc.text(`${key}:`, margin, leftColumnY);
                doc.setFont('helvetica', 'normal');
                doc.text(displayValue, margin + doc.getTextWidth(`${key}: `) + 2, leftColumnY);
                leftColumnY += lineHeight;
            } else {
                doc.setFont('helvetica', 'bold');
                doc.text(`${key}:`, columnWidth, rightColumnY);
                doc.setFont('helvetica', 'normal');
                doc.text(displayValue, columnWidth + doc.getTextWidth(`${key}: `) + 2, rightColumnY);
                rightColumnY += lineHeight;
            }
        });

        y = Math.max(leftColumnY, rightColumnY);
    };

    // Main Title and Info
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#111827'); // Almost black
    doc.text(`Vehicle Data Sheet`, doc.internal.pageSize.getWidth() / 2, y, { align: 'center' });
    y += lineHeight * 2;
    doc.setFontSize(20);
    doc.setTextColor('#4b5563'); // Gray
    doc.text(`${documentVehicle.make} ${documentVehicle.model}`, doc.internal.pageSize.getWidth() / 2, y, { align: 'center' });
    y += lineHeight + 5;
    doc.setDrawColor('#d1d5db'); // Light gray line
    doc.line(margin, y, doc.internal.pageSize.getWidth() - margin, y);

    // Prepare data
    const generalDetails = {
        'VIN': documentVehicle.vin,
        'License Plate': documentVehicle.licensePlate,
        'Purchase Date': formatDate(documentVehicle.purchaseDate),
        'Purchase Price': documentVehicle.purchasePrice ? `$${documentVehicle.purchasePrice}` : null,
        'Provider': documentVehicle.provider,
    };

    const technicalDetails = {
        'Number of Seats': documentVehicle.numberOfSeats,
        'Color': documentVehicle.color,
        'Front Tires': documentVehicle.frontTires,
        'Rear Tires': documentVehicle.rearTires,
        'Fiscal Power': documentVehicle.fiscalPower,
        'Weight': documentVehicle.weight,
        'Dimensions': documentVehicle.dimensions,
    };

    const fuelDetails = {
        'Type': documentVehicle.fuelType,
        'Provider': documentVehicle.fuelProvider,
        'Card Number': documentVehicle.fuelCardNumber,
        'Exemption Certificate': documentVehicle.fuelExemptionCertificate,
    };

    const insuranceDetails = {
        'Company': documentVehicle.insuranceCompany,
        'Policy Number': documentVehicle.insurancePolicy,
        'Start Date': formatDate(documentVehicle.insuranceStartDate),
        'End Date': formatDate(documentVehicle.insuranceEndDate),
        'Value': documentVehicle.insuranceValue ? `$${documentVehicle.insuranceValue}` : null,
        'Type': documentVehicle.insuranceType,
    };

    addSection('General Information', generalDetails);
    addSection('Technical Specifications', technicalDetails);
    addSection('Fuel Details', fuelDetails);
    addSection('Insurance Information', insuranceDetails);

    doc.save(`${documentVehicle.make}_${documentVehicle.model}_data_sheet.pdf`);
  };

  const containerStyle = "p-4 sm:p-8 max-w-6xl mx-auto font-[Inter] min-h-screen bg-gray-900 text-gray-100 transition-colors duration-300";
  const cardStyle = "bg-gray-800 p-6 rounded-3xl shadow-2xl border-2 border-gray-700 mb-6 transition-all duration-300";
  const inputStyle = "w-full p-3 mb-4 bg-gray-700 text-gray-100 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors duration-200";
  const buttonStyle = "w-full py-3 px-4 rounded-xl text-white font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center";

  const filteredVehicles = vehicles.filter(vehicle =>
    vehicle.make.toLowerCase().includes(filterMake.toLowerCase())
  );

  return (
    <div className={containerStyle}>
      <header className="text-center mb-10">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-2 tracking-wide">My Vehicle Tracker</h1>
        <p className="text-sm text-gray-400">
          Your data is securely saved with ID: <span className="font-mono text-gray-300 break-all">{userId || 'Loading...'}</span>
        </p>
      </header>

      {error && (
        <div className="bg-red-900 border border-red-700 text-red-300 px-4 py-3 rounded-xl mb-6 text-center shadow-md">
          {error}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex flex-col sm:flex-row justify-center mb-8 space-y-3 sm:space-y-0 sm:space-x-4">
        <button
          onClick={() => setActiveTab('addVehicle')}
          className={`py-3 px-8 rounded-full font-bold transition-all duration-300 ${activeTab === 'addVehicle' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
        >
          <Plus className="inline-block mr-2 h-5 w-5" />
          Add/Edit Vehicle
        </button>
        <button
          onClick={() => setActiveTab('viewVehicles')}
          className={`py-3 px-8 rounded-full font-bold transition-all duration-300 ${activeTab === 'viewVehicles' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
        >
          <Car className="inline-block mr-2 h-5 w-5" />
          My Vehicles
        </button>
      </div>

      {/* Tab Content - Conditionally rendered */}
      {activeTab === 'addVehicle' && (
        <div className={cardStyle}>
          <h2 className="text-2xl font-bold mb-6 text-gray-200 flex items-center">
            <LayoutGrid className="mr-3 h-6 w-6 text-indigo-400" />
            {isEditing ? 'Edit Vehicle' : 'Add New Vehicle'}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              <Section title="General Description" icon={<Info />} >
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" placeholder="Make (e.g., Toyota)*" value={make} onChange={(e) => setMake(e.target.value)} className={inputStyle} required />
                  <input type="text" placeholder="Model (e.g., Camry)*" value={model} onChange={(e) => setModel(e.target.value)} className={inputStyle} required />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="number" placeholder="Year of acquisition*" value={year} onChange={(e) => setYear(e.target.value)} className={inputStyle} min="1886" required />
                  <input type="text" placeholder="VIN (Optional)" value={vin} onChange={(e) => setVin(e.target.value)} className={inputStyle} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" placeholder="License Plate (Optional)" value={licensePlate} onChange={(e) => setLicensePlate(e.target.value)} className={inputStyle} />
                  <input type="date" placeholder="Purchase Date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className={inputStyle} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="number" step="0.01" placeholder="Purchase Price (Optional)" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} className={inputStyle} />
                  <input type="text" placeholder="Provider" value={provider} onChange={(e) => setProvider(e.target.value)} className={inputStyle} />
                </div>
              </Section>
              
              <Section title="Technical Description" icon={<Gauge />}>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="number" placeholder="Number of Seats" value={numberOfSeats} onChange={(e) => setNumberOfSeats(e.target.value)} className={inputStyle} />
                  <input type="text" placeholder="Color" value={color} onChange={(e) => setColor(e.target.value)} className={inputStyle} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" placeholder="Front Tires (e.g., 205/55R16)" value={frontTires} onChange={(e) => setFrontTires(e.target.value)} className={inputStyle} />
                  <input type="text" placeholder="Rear Tires (e.g., 205/55R16)" value={rearTires} onChange={(e) => setRearTires(e.target.value)} className={inputStyle} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" placeholder="Fiscal Power (e.g., 8 CV)" value={fiscalPower} onChange={(e) => setFiscalPower(e.target.value)} className={inputStyle} />
                  <input type="text" placeholder="Weight (e.g., 1500 kg)" value={weight} onChange={(e) => setWeight(e.target.value)} className={inputStyle} />
                </div>
                <input type="text" placeholder="Dimensions (e.g., L x W x H)" value={dimensions} onChange={(e) => setDimensions(e.target.value)} className={inputStyle} />
              </Section>

              <Section title="Fuel" icon={<Fuel />}>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" placeholder="Fuel Type" value={fuelType} onChange={(e) => setFuelType(e.target.value)} className={inputStyle} />
                  <input type="text" placeholder="Fuel Provider" value={fuelProvider} onChange={(e) => setFuelProvider(e.target.value)} className={inputStyle} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" placeholder="Fuel Card Number" value={fuelCardNumber} onChange={(e) => setFuelCardNumber(e.target.value)} className={inputStyle} />
                  <input type="text" placeholder="Fuel Exemption Certificate Number" value={fuelExemptionCertificate} onChange={(e) => setFuelExemptionCertificate(e.target.value)} className={inputStyle} />
                </div>
              </Section>

              <Section title="Insurance" icon={<Building />}>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" placeholder="Company" value={insuranceCompany} onChange={(e) => setInsuranceCompany(e.target.value)} className={inputStyle} />
                  <input type="text" placeholder="Policy Number" value={insurancePolicy} onChange={(e) => setInsurancePolicy(e.target.value)} className={inputStyle} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="text-sm text-gray-400">Start Date</label>
                  <label className="text-sm text-gray-400">End Date</label>
                  <input type="date" value={insuranceStartDate} onChange={(e) => setInsuranceStartDate(e.target.value)} className={inputStyle} />
                  <input type="date" value={insuranceEndDate} onChange={(e) => setInsuranceEndDate(e.target.value)} className={inputStyle} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="number" step="0.01" placeholder="Value" value={insuranceValue} onChange={(e) => setInsuranceValue(e.target.value)} className={inputStyle} />
                  <input type="text" placeholder="Type of Insurance" value={insuranceType} onChange={(e) => setInsuranceType(e.target.value)} className={inputStyle} />
                </div>
              </Section>

              <Section title="Vignette" icon={<HandCoins />}>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" placeholder="Vignette Number" value={vignetteNumber} onChange={(e) => setVignetteNumber(e.target.value)} className={inputStyle} />
                  <input type="number" step="0.01" placeholder="Value" value={vignetteValue} onChange={(e) => setVignetteValue(e.target.value)} className={inputStyle} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="text-sm text-gray-400">Start Date</label>
                  <label className="text-sm text-gray-400">End Date</label>
                  <input type="date" value={vignetteStartDate} onChange={(e) => setVignetteStartDate(e.target.value)} className={inputStyle} />
                  <input type="date" value={vignetteEndDate} onChange={(e) => setVignetteEndDate(e.target.value)} className={inputStyle} />
                </div>
              </Section>
            </div>
            
            <div className="mt-8 space-y-4">
              <button
                type="submit"
                className={`${buttonStyle} ${isEditing ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-indigo-600 hover:bg-indigo-700'}`}
              >
                {isEditing ? 'Update Vehicle' : 'Add Vehicle'}
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setCurrentVehicleId(null);
                    resetForm();
                  }}
                  className={`${buttonStyle} bg-gray-600 hover:bg-gray-700`}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === 'viewVehicles' && (
        <div className={cardStyle}>
          <h2 className="text-2xl font-bold mb-6 text-gray-200 flex items-center">
            <FolderOpen className="mr-3 h-6 w-6 text-indigo-400" />
            My Vehicles
          </h2>
          <div className="flex flex-col sm:flex-row justify-between items-center mb-6 space-y-4 sm:space-y-0 sm:space-x-4">
            <input
              type="text"
              placeholder="Filter by Make..."
              value={filterMake}
              onChange={(e) => setFilterMake(e.target.value)}
              className={`${inputStyle} mb-0 flex-grow`}
            />
            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <span className="text-gray-400 font-medium">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="p-2 bg-gray-700 text-gray-100 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="make">Make</option>
                <option value="year">Year</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row justify-between items-center mb-6 space-y-2 sm:space-y-0 sm:space-x-4">
            <span className="text-sm font-bold text-gray-400">Total Maintenance Cost: <span className="text-emerald-500 font-extrabold text-lg">${totalMaintenanceCost.toFixed(2)}</span></span>
            <div className="flex space-x-2">
              <button
                onClick={handleExport}
                className="py-2 px-4 text-sm rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors duration-200 flex items-center"
              >
                <FileDown className="mr-2 h-4 w-4" /> Export
              </button>
              <label className="py-2 px-4 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors duration-200 cursor-pointer flex items-center">
                <FileUp className="mr-2 h-4 w-4" /> {isImporting ? 'Importing...' : 'Import'}
                <input
                  type="file"
                  className="hidden"
                  accept=".json"
                  onChange={handleImport}
                  disabled={isImporting}
                />
              </label>
            </div>
          </div>
          {loading || isImporting ? (
            <p className="text-center text-gray-500">Loading vehicles...</p>
          ) : filteredVehicles.length === 0 ? (
            <p className="text-center text-gray-500">No vehicles match your filter.</p>
          ) : (
            <ul className="space-y-6">
              {filteredVehicles.map((vehicle) => (
                <li key={vehicle.id} className="bg-gray-700 p-6 rounded-2xl shadow-inner flex flex-col transition-all duration-300 transform hover:bg-gray-600">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                    <div className="flex-1">
                      <h3 className="text-xl font-medium text-gray-100">{vehicle.year} <span className="font-bold">{vehicle.make}</span> {vehicle.model}</h3>
                      <p className="text-sm text-gray-400">License Plate: {vehicle.licensePlate || 'N/A'}</p>
                      {vehicle.insuranceEndDate && (
                        <p className={`text-sm font-semibold mt-1 flex items-center ${getRemainingDays(vehicle.insuranceEndDate) <= 30 ? 'text-red-400' : 'text-emerald-500'}`}>
                          <Calendar className="mr-1 h-4 w-4" />
                          Insurance expires in {getRemainingDays(vehicle.insuranceEndDate)} days
                        </p>
                      )}
                    </div>
                    <div className="mt-4 sm:mt-0 sm:ml-4 flex space-x-2">
                      <button
                        onClick={() => handleEdit(vehicle)}
                        className="p-2 rounded-full bg-yellow-500 hover:bg-yellow-600 text-white transition-colors duration-200"
                        title="Edit Vehicle"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(vehicle.id)}
                        className="p-2 rounded-full bg-red-500 hover:bg-red-600 text-white transition-colors duration-200"
                        title="Delete Vehicle"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => toggleExpand(vehicle.id)}
                        className="p-2 rounded-full bg-gray-500 hover:bg-gray-600 text-white transition-colors duration-200"
                        title="Toggle Details"
                      >
                        {expandedVehicleId === vehicle.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  {expandedVehicleId === vehicle.id && <VehicleDetails vehicle={vehicle} getRemainingDays={getRemainingDays} formatDate={formatDate} db={db} userId={userId} openDocumentModal={openDocumentModal} inputStyle={inputStyle} />}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {showModal && (
        <ConfirmationModal
          message="Are you sure you want to delete this vehicle? This action cannot be undone."
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        />
      )}

      {showDocumentModal && (
        <DocumentModal 
          title={documentTitle} 
          onClose={() => setShowDocumentModal(false)}
          onDownloadPdf={handleDownloadPdf}
        >
          {documentContent}
        </DocumentModal>
      )}
    </div>
  );
};

// Reusable Section component for the form
const Section = ({ title, icon, children }) => {
  return (
    <div className="p-4 bg-gray-700 rounded-xl shadow-inner">
      <h3 className="text-lg font-bold text-indigo-400 mb-4 flex items-center">
        {icon && React.cloneElement(icon, { className: "mr-2 h-5 w-5" })}
        {title}
      </h3>
      {children}
    </div>
  );
};


// Component to display all vehicle details including maintenance
const VehicleDetails = ({ vehicle, getRemainingDays, formatDate, db, userId, openDocumentModal, inputStyle }) => {

  const DetailItem = ({ label, value, icon }) => (
    <div className="flex items-center space-x-2 text-gray-300">
      {icon && React.cloneElement(icon, { className: "h-5 w-5 text-indigo-400" })}
      <span className="font-semibold">{label}:</span>
      <span className="text-gray-200">{value || 'N/A'}</span>
    </div>
  );

  const GeneralDetails = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <DetailItem label="Make" value={vehicle.make} icon={<Factory />} />
      <DetailItem label="Model" value={vehicle.model} icon={<Car />} />
      <DetailItem label="Year" value={vehicle.year} icon={<Calendar />} />
      <DetailItem label="VIN" value={vehicle.vin} icon={<Clipboard />} />
      <DetailItem label="License Plate" value={vehicle.licensePlate} icon={<Key />} />
      <DetailItem label="Purchase Date" value={formatDate(vehicle.purchaseDate)} icon={<Calendar />} />
      <DetailItem label="Purchase Price" value={vehicle.purchasePrice ? `$${vehicle.purchasePrice}` : null} icon={<HandCoins />} />
      <DetailItem label="Provider" value={vehicle.provider} icon={<Building />} />
    </div>
  );

  const TechnicalDetails = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <DetailItem label="Seats" value={vehicle.numberOfSeats} icon={<Users />} />
      <DetailItem label="Color" value={vehicle.color} icon={<Droplet />} />
      <DetailItem label="Front Tires" value={vehicle.frontTires} icon={<Gauge />} />
      <DetailItem label="Rear Tires" value={vehicle.rearTires} icon={<Gauge />} />
      <DetailItem label="Fiscal Power" value={vehicle.fiscalPower} icon={<Info />} />
      <DetailItem label="Weight" value={vehicle.weight} icon={<Gauge />} />
      <DetailItem label="Dimensions" value={vehicle.dimensions} icon={<LayoutGrid />} />
    </div>
  );

  const FuelDetails = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <DetailItem label="Type" value={vehicle.fuelType} icon={<Fuel />} />
      <DetailItem label="Provider" value={vehicle.fuelProvider} icon={<Building />} />
      <DetailItem label="Card" value={vehicle.fuelCardNumber} icon={<Clipboard />} />
      <DetailItem label="Certificate" value={vehicle.fuelExemptionCertificate} icon={<ScrollText />} />
    </div>
  );

  const InsuranceDetails = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <DetailItem label="Company" value={vehicle.insuranceCompany} icon={<Building />} />
      <DetailItem label="Policy" value={vehicle.insurancePolicy} icon={<Clipboard />} />
      <DetailItem label="Start Date" value={formatDate(vehicle.insuranceStartDate)} icon={<Calendar />} />
      <DetailItem label="End Date" value={formatDate(vehicle.insuranceEndDate)} icon={<Calendar />} />
      {vehicle.insuranceEndDate && (
        <DetailItem label="Days Remaining" value={getRemainingDays(vehicle.insuranceEndDate)} icon={<Calendar />} />
      )}
      <DetailItem label="Value" value={vehicle.insuranceValue ? `$${vehicle.insuranceValue}` : null} icon={<HandCoins />} />
      <DetailItem label="Type" value={vehicle.insuranceType} icon={<Info />} />
    </div>
  );

  const VignetteDetails = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DetailItem label="Number" value={vehicle.vignetteNumber} icon={<Clipboard />} />
        <DetailItem label="Value" value={vehicle.vignetteValue ? `$${vehicle.vignetteValue}` : null} icon={<HandCoins />} />
        <DetailItem label="Start Date" value={formatDate(vehicle.vignetteStartDate)} icon={<Calendar />} />
        <DetailItem label="End Date" value={formatDate(vehicle.vignetteEndDate)} icon={<Calendar />} />
    </div>
  );

  const CombinedDataSheetDocument = () => (
    <div className="p-4 space-y-6 text-gray-200">
      <h1 className="text-3xl font-bold text-gray-100 text-center">Data Sheet: {vehicle.make} {vehicle.model}</h1>
      <div className="border-b-2 border-gray-600 pb-4">
        <h2 className="text-xl font-semibold text-indigo-400 mb-2">General Description</h2>
        <GeneralDetails />
      </div>
      <div className="border-b-2 border-gray-600 pb-4">
        <h2 className="text-xl font-semibold text-indigo-400 mb-2">Technical Description</h2>
        <TechnicalDetails />
      </div>
      <div className="border-b-2 border-gray-600 pb-4">
        <h2 className="text-xl font-semibold text-indigo-400 mb-2">Fuel</h2>
        <FuelDetails />
      </div>
      <div className="border-b-2 border-gray-600 pb-4">
        <h2 className="text-xl font-semibold text-indigo-400 mb-2">Insurance</h2>
        <InsuranceDetails />
      </div>
    </div>
  );


  return (
    <div className="mt-6 pt-4 border-t border-gray-600">
      <h4 className="text-md font-semibold text-gray-200">Detailed Information</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 text-sm">
        <div className="bg-gray-800 p-4 rounded-lg shadow-sm flex flex-col">
          <h5 className="font-bold text-indigo-400 mb-2 flex items-center"><Info className="mr-2 h-4 w-4" />General</h5>
          <GeneralDetails />
          <div className="mt-auto flex justify-end pt-2">
            <button
              onClick={() => openDocumentModal('General Details', <GeneralDetails />, vehicle)}
              className="py-1 px-3 text-xs rounded-lg bg-gray-600 hover:bg-gray-700 text-white font-medium transition-colors"
            >
              View Document
            </button>
          </div>
        </div>
        <div className="bg-gray-800 p-4 rounded-lg shadow-sm flex flex-col">
          <h5 className="font-bold text-indigo-400 mb-2 flex items-center"><Gauge className="mr-2 h-4 w-4" />Technical</h5>
          <TechnicalDetails />
          <div className="mt-auto flex justify-end pt-2">
            <button
              onClick={() => openDocumentModal('Technical Details', <TechnicalDetails />, vehicle)}
              className="py-1 px-3 text-xs rounded-lg bg-gray-600 hover:bg-gray-700 text-white font-medium transition-colors"
            >
              View Document
            </button>
          </div>
        </div>
        <div className="bg-gray-800 p-4 rounded-lg shadow-sm flex flex-col">
          <h5 className="font-bold text-indigo-400 mb-2 flex items-center"><Fuel className="mr-2 h-4 w-4" />Fuel</h5>
          <FuelDetails />
          <div className="mt-auto flex justify-end pt-2">
            <button
              onClick={() => openDocumentModal('Fuel Details', <FuelDetails />, vehicle)}
              className="py-1 px-3 text-xs rounded-lg bg-gray-600 hover:bg-gray-700 text-white font-medium transition-colors"
            >
              View Document
            </button>
          </div>
        </div>
        <div className="bg-gray-800 p-4 rounded-lg shadow-sm flex flex-col">
          <h5 className="font-bold text-indigo-400 mb-2 flex items-center"><Building className="mr-2 h-4 w-4" />Insurance</h5>
          <InsuranceDetails />
          <div className="mt-auto flex justify-end pt-2">
            <button
              onClick={() => openDocumentModal('Insurance Details', <InsuranceDetails />, vehicle)}
              className="py-1 px-3 text-xs rounded-lg bg-gray-600 hover:bg-gray-700 text-white font-medium transition-colors"
            >
              View Document
            </button>
          </div>
        </div>
        <div className="bg-gray-800 p-4 rounded-lg shadow-sm flex flex-col">
          <h5 className="font-bold text-indigo-400 mb-2 flex items-center"><HandCoins className="mr-2 h-4 w-4" />Vignette</h5>
          <VignetteDetails />
          <div className="mt-auto flex justify-end pt-2">
            <button
              onClick={() => openDocumentModal('Vignette Details', <VignetteDetails />, vehicle)}
              className="py-1 px-3 text-xs rounded-lg bg-gray-600 hover:bg-gray-700 text-white font-medium transition-colors"
            >
              View Document
            </button>
          </div>
        </div>
      </div>
      <div className="mt-6 pt-4 border-t border-gray-600">
        <button
          onClick={() => openDocumentModal('Vehicle Data Sheet', <CombinedDataSheetDocument />, vehicle)}
          className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors w-full flex items-center justify-center"
        >
          <ScrollText className="mr-2 h-5 w-5" />
          View Combined Data Sheet
        </button>
      </div>
      <MaintenanceSection vehicleId={vehicle.id} db={db} userId={userId} formatDate={formatDate} inputStyle={inputStyle} />
    </div>
  );
};

const MaintenanceSection = ({ vehicleId, db, userId, formatDate, inputStyle }) => {
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [maintenanceDate, setMaintenanceDate] = useState('');
  const [maintenanceDescription, setMaintenanceDescription] = useState('');
  const [maintenanceCost, setMaintenanceCost] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [isEditingRecord, setIsEditingRecord] = useState(false);
  const [currentRecordId, setCurrentRecordId] = useState(null);

  const [showRecordModal, setShowRecordModal] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState(null);

  useEffect(() => {
    if (!db || !userId || !vehicleId) return;

    const maintenanceCollectionRef = collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles/${vehicleId}/maintenance`);

    const unsubscribe = onSnapshot(
      maintenanceCollectionRef,
      (snapshot) => {
        const records = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setMaintenanceRecords(records.sort((a, b) => new Date(b.date) - new Date(a.date)));
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching maintenance records:', err);
        setError('Failed to load maintenance history.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [db, userId, vehicleId]);

  const handleAddOrUpdateRecord = async (e) => {
    e.preventDefault();
    if (!maintenanceDate || !maintenanceDescription || !maintenanceCost) {
      setError("Please fill all fields for the maintenance record.");
      return;
    }
    setError(null);

    try {
      const maintenanceCollectionRef = collection(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles/${vehicleId}/maintenance`);
      
      const recordData = {
        date: maintenanceDate,
        description: maintenanceDescription,
        cost: parseFloat(maintenanceCost),
      };

      if (isEditingRecord && currentRecordId) {
        const recordDocRef = doc(maintenanceCollectionRef, currentRecordId);
        await setDoc(recordDocRef, recordData, { merge: true });
        setIsEditingRecord(false);
        setCurrentRecordId(null);
      } else {
        await addDoc(maintenanceCollectionRef, recordData);
      }

      setMaintenanceDate('');
      setMaintenanceDescription('');
      setMaintenanceCost('');
      setShowForm(false);
    } catch (err) {
      console.error('Error saving maintenance record:', err);
      setError('Failed to save maintenance record.');
    }
  };

  const handleDeleteRecordClick = (recordId) => {
    setRecordToDelete(recordId);
    setShowRecordModal(true);
  };

  const confirmDeleteRecord = async () => {
    setError(null);
    setShowRecordModal(false);
    if (!recordToDelete) return;

    try {
      const recordDocRef = doc(db, `artifacts/${typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'}/users/${userId}/vehicles/${vehicleId}/maintenance/${recordToDelete}`);
      await deleteDoc(recordDocRef);
      setRecordToDelete(null);
    } catch (err) {
      console.error('Failed to delete maintenance record:', err);
      setError('Failed to delete maintenance record.');
    }
  };

  const cancelDeleteRecord = () => {
    setShowRecordModal(false);
    setRecordToDelete(null);
  };

  const handleEditRecord = (record) => {
    setIsEditingRecord(true);
    setCurrentRecordId(record.id);
    setMaintenanceDate(record.date);
    setMaintenanceDescription(record.description);
    setMaintenanceCost(record.cost);
    setShowForm(true);
  };

  const costTotal = maintenanceRecords.reduce((total, record) => total + (record.cost || 0), 0);

  return (
    <div className="mt-6 pt-4 border-t border-gray-600">
      <h4 className="text-lg font-semibold text-gray-200">Maintenance History</h4>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-gray-400">Total Cost: <span className="text-emerald-500 font-bold">${costTotal.toFixed(2)}</span></p>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setIsEditingRecord(false);
            setMaintenanceDate('');
            setMaintenanceDescription('');
            setMaintenanceCost('');
          }}
          className="py-2 px-4 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors"
        >
          <Plus className="inline-block mr-1 h-4 w-4" />
          {showForm ? 'Cancel' : 'Add Record'}
        </button>
      </div>

      {error && (
        <div className="bg-red-900 border border-red-700 text-red-300 px-4 py-3 rounded-xl mb-4 text-center">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAddOrUpdateRecord} className="bg-gray-700 p-4 rounded-xl mb-4 shadow-inner">
          <input type="date" value={maintenanceDate} onChange={(e) => setMaintenanceDate(e.target.value)} className={inputStyle} required />
          <input type="text" placeholder="Description (e.g., Oil Change)" value={maintenanceDescription} onChange={(e) => setMaintenanceDescription(e.target.value)} className={inputStyle} required />
          <input type="number" step="0.01" placeholder="Cost (e.g., 45.50)" value={maintenanceCost} onChange={(e) => setMaintenanceCost(e.target.value)} className={inputStyle} required />
          <button type="submit" className="w-full py-2 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors">
            {isEditingRecord ? 'Update Record' : 'Save Record'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-center text-gray-500">Loading maintenance records...</p>
      ) : maintenanceRecords.length === 0 ? (
        <p className="text-center text-gray-500">No maintenance records found.</p>
      ) : (
        <ul className="space-y-3">
          {maintenanceRecords.map((record) => (
            <li key={record.id} className="bg-gray-800 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center shadow-md">
              <div className="flex-1 mb-2 sm:mb-0">
                <p className="font-semibold text-gray-100">{record.description}</p>
                <p className="text-sm text-gray-400">{formatDate(record.date)}</p>
              </div>
              <div className="flex space-x-2 items-center">
                <p className="font-bold text-lg text-emerald-400">${record.cost.toFixed(2)}</p>
                <button
                  onClick={() => handleEditRecord(record)}
                  className="p-2 rounded-full bg-yellow-500 hover:bg-yellow-600 text-white transition-colors"
                  title="Edit Record"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDeleteRecordClick(record.id)}
                  className="p-2 rounded-full bg-red-500 hover:bg-red-600 text-white transition-colors"
                  title="Delete Record"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      
      {showRecordModal && (
        <ConfirmationModal
          message="Are you sure you want to delete this maintenance record?"
          onConfirm={confirmDeleteRecord}
          onCancel={cancelDeleteRecord}
        />
      )}
    </div>
  );
};

export default App;

