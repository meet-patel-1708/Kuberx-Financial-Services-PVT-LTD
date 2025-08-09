import { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert, Image } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { pick } from '@react-native-documents/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useToast } from './toastMessage';
// ✅ FIXED: Use fetch instead of axios for better React Native compatibility
const API_BASE_URL = 'http://<your-IP-address>:5000';


const secondary = '#007bff';
const success = '#28a745';
const danger = '#dc3545';
const warning = '#ffc107';
const AdditionalDetails = ({ route }) => {
  const { name, email, mobileNumber, dob } = route?.params || {};
  const [isNominated, setIsNominated] = useState(false);
  const [userID, setUserID] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
   const { 
    showSuccess, 
    showError, 
    showWarning, 
    showInfo, 
    ToastComponent 
  } = useToast();
  // Fixed field names to match backend schema
  const [personalDetails, setPersonalDetails] = useState({
    fatherName: '',
    gender: '',
    maritalStatus: '',
    education: '', 
    annualIncome: '', 
    occupation: '',
    yourNetworth: '',
    tradingExperience: '',
    commodityTradeClassification: '',
    tradingAccountSettlement: '',
    password:''
  });
  
  // User documents state
  const [userDocuments, setUserDocuments] = useState({
    panCard: null,
    aadharCard: null,
    electionCard: null,
    cheque: null,
    photo: null
  });
  
  // Fixed security questions structure to match backend
  const [securityQuestions, setSecurityQuestions] = useState({
    politicalParty: '',
    annualReport: '',
    taxOutsideIndia: '', 
    accountStatement: '',
    electronicMode: '',
    internetTrading: '',
    dpCredit: '',
    pledgeInstruction: '',
    electionTransaction: '', 
    sebiAction: '',
    shareEmailRTA: '',
    dividendECS: ''
  });

  // Fixed nominee structure to match backend
  const [nominee, setNominee] = useState({
    nomineeName: '',
    nomineeEmail: '',
    nomineeDOB: '',
    nomineeMobileNumber: '',
    nomineeRelation: '',
    nomineeDocuments: {
      aadharCard: null,
      panCard: null,
      electionCard: null,
      photo: null
    }
  });
  // ✅ FIXED: Generate User ID function with fetch instead of axios
  const generateUserId = async () => {
    try {
      console.log('📝 Attempting to generate User ID...');
      console.log('🌐 API URL:', `${API_BASE_URL}/generate-userid`);
      
      // First test connection
      const connectionOk = await testConnection();
      if (!connectionOk) {
        return null;
      }
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
      
      const response = await fetch(`${API_BASE_URL}/generate-userid`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({}), // Empty body for POST request
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      console.log('📊 Response status:', response.status);
      console.log('📊 Response headers:', response.headers);
      
      if (!response.ok) {
        throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('📝 Generate UserID Response:', result);
      
      if (result && result.success && result.userId) {
        const generatedUserID = result.userId;
        setUserID(generatedUserID);
        console.log('✅ User ID generated successfully:', generatedUserID);
        showSuccess('User ID Generated Successfully',5000);
        return generatedUserID;
      } else {
        throw new Error(result?.message || 'Invalid response from server');
      }
    } catch (error) {
      console.error('❌ Error generating User ID:', error);
      
      let errorMessage = 'Failed to generate User ID';
      
      if (error.name === 'AbortError') {
        errorMessage = 'Request timeout. Please check your connection and try again.';
      } else if (error.message.includes('Network request failed')) {
        errorMessage = 'Network error. Please check if the server is running and accessible.';
      } else if (error.message.includes('fetch')) {
        errorMessage = 'Connection error. Please verify the server URL and network connection.';
      } else {
        errorMessage = error.message || 'Unknown error occurred';
      }
      
      Alert.alert("Error", errorMessage);
      return null;
    }
  };

  // ✅ IMPROVED: Handle form submission with fetch
  const handleSubmit = async () => {
    // Prevent multiple submissions
    if (isSubmitting) {
      showWarning('Wait Your Appliation SUbmission in process',5000)
      return;
    }

    // Validate required fields
    if (!isFormValid()) {
      showError('Please Fill All Required Fields',5000)
      return;
    }

    setIsSubmitting(true);

    try {
      // Generate User ID first
      const generatedUserID = await generateUserId();
      if (!generatedUserID) {
        setIsSubmitting(false);
        return;
      }

      // Prepare user data according to backend schema
      const userData = {
        UserID: generatedUserID,
        Name: name,
        Email: email,
        MobileNumber: mobileNumber,
        FatherName: personalDetails.fatherName,
        Gender: personalDetails.gender,
        MaritalStatus: personalDetails.maritalStatus,
        Education: personalDetails.education, // ✅ Fixed: was 'Eduction'
        AnnualIncome: personalDetails.annualIncome,
        Occupation: personalDetails.occupation,
        YourNetworth: personalDetails.yourNetworth,
        TradingExperience: personalDetails.tradingExperience,
        CommodityTradeClassification: personalDetails.commodityTradeClassification,
        TradingAccountSettlement: personalDetails.tradingAccountSettlement,
        Password:personalDetails.password,
        // User Documents
        UserDocuments: {
          PanCard: userDocuments.panCard || null,
          AadharCard: userDocuments.aadharCard || null,
          ElectionCard: userDocuments.electionCard || null,
          Cheque: userDocuments.cheque || null,
          Photo: userDocuments.photo || null
        },
        
        // ✅ Fixed security questions structure
        SecurityQuestions: {
          PoliticalParty: securityQuestions.politicalParty,
          AnnualReport: securityQuestions.annualReport,
          TaxOutsideIndia: securityQuestions.taxOutsideIndia, // ✅ Fixed field name
          AccountStatement: securityQuestions.accountStatement,
          ElectronicMode: securityQuestions.electronicMode,
          InternetTrading: securityQuestions.internetTrading,
          DPCredit: securityQuestions.dpCredit,
          PledgeInstruction: securityQuestions.pledgeInstruction,
          ElectionTransaction: securityQuestions.electionTransaction,
          SebiAction: securityQuestions.sebiAction,
          ShareEmailRTA: securityQuestions.shareEmailRTA, // ✅ Fixed field name
          DividendECS: securityQuestions.dividendECS
        },
        
        // ✅ Fixed nominee structure
        Nominee: {
          isNominated: isNominated,
          NomineeName: nominee.nomineeName,
          NomineeEmail: nominee.nomineeEmail,
          NomineeDOB: nominee.nomineeDOB,
          NomineeMobileNumber: nominee.nomineeMobileNumber,
          NomineeRelation: nominee.nomineeRelation,
          NomineeDocuments: {
            AadharCard: nominee.nomineeDocuments.aadharCard || null,
            PanCard: nominee.nomineeDocuments.panCard || null,
            ElectionCard: nominee.nomineeDocuments.electionCard || null,
            Photo: nominee.nomineeDocuments.photo || null
          }
        }
      };

      console.log('📤 Sending user data:', JSON.stringify(userData, null, 2));

      // ✅ Submit user data with fetch
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
      
      const response = await fetch(`${API_BASE_URL}/api/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(userData),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      console.log('📊 Submit response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Server error response:', errorText);
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }
      
      const result = await response.json();
      console.log('✅ Submit response:', result);
      
      if (result && result.success) {
        showSuccess('Your Data Saved Successfully and you got you userid and password in mail');
        // Send User ID email
        await sendUserIdToEmail(generatedUserID);
      } else {
        throw new Error(result?.message || 'Failed to save user data');
      }
      
    } catch (error) {
      console.error("❌ Submit error:", error);
      
      let errorMessage = 'Failed to save data';
      
      if (error.name === 'AbortError') {
        errorMessage = 'Request timeout. Please try again.';
      } else if (error.message.includes('Network request failed')) {
        errorMessage = 'Network error. Please check your connection.';
      } else {
        errorMessage = error.message || 'Unknown error occurred';
      }
      
      showError(`Eror: ${errorMessage}`,5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ✅ IMPROVED: Send User ID to email with fetch
  const sendUserIdToEmail = async (userId) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      
      const response = await fetch(`${API_BASE_URL}/send-userID`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          userId: userId,
          email: email,
          name: name
        }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('📧 Email send result:', result);
      
      if (result.success) {
        showSuccess('Email Send you successfully');
      } else {
        throw new Error(result.message || 'Failed to send email');
      }
    } catch (error) {
      console.error("❌ Email send error:", error);
      showWarning('Data Saved Successfully but email is not sent! Please contact to our executive!');
    }
  };
  // Fixed picker field configurations
  const pickerFields = [
    {
      key: 'gender',
      label: 'Gender *',
      options: [
        { label: 'Male', value: 'Male' },
        { label: 'Female', value: 'Female' },
        { label: 'Other', value: 'Other' }
      ]
    },
    {
      key: 'maritalStatus',
      label: 'Marital Status *',
      options: [
        { label: 'Single', value: 'Single' },
        { label: 'Married', value: 'Married' }
      ]
    },
    {
      key: 'education',
      label: 'Education *',
      options: [
        { label: 'Graduate', value: 'Graduate' },
        { label: 'Post Graduate', value: 'Post Graduate' },
        { label: 'Doctorate', value: 'Doctorate' },
        { label: 'Other', value: 'Other' }
      ]
    },
    {
      key: 'annualIncome',
      label: 'Annual Income *',
      options: [
        { label: 'Below 1 Lakh', value: 'Below 1 Lakh' },
        { label: '1-5 Lakhs', value: '1-5 Lakhs' },
        { label: '5-10 Lakhs', value: '5-10 Lakhs' },
        { label: 'Above 10 Lakhs', value: 'Above 10 Lakhs' }
      ]
    },
    {
      key: 'occupation',
      label: 'Occupation *',
      options: [
        { label: 'Salaried', value: 'Salaried' },
        { label: 'Self-Employed', value: 'Self-Employed' },
        { label: 'Student', value: 'Student' },
        { label: 'Retired', value: 'Retired' },
        { label: 'Other', value: 'Other' }
      ]
    },
    {
      key: 'yourNetworth',
      label: 'Your Net Worth *',
      options: [
        { label: 'Below 5 Lakhs', value: 'Below 5 Lakhs' },
        { label: '5-20 Lakhs', value: '5-20 Lakhs' },
        { label: 'Above 20 Lakhs', value: 'Above 20 Lakhs' }
      ]
    },
    {
      key: 'tradingExperience',
      label: 'Trading Experience *',
      options: [
        { label: 'No Experience', value: 'No Experience' },
        { label: 'Less than 1 Year', value: 'Less than 1 Year' },
        { label: '1-3 Years', value: '1-3 Years' },
        { label: 'More than 3 Years', value: 'More than 3 Years' }
      ]
    },
    {
      key: 'tradingAccountSettlement',
      label: 'Trading Account Settlement *',
      options: [
        { label: 'Monthly', value: 'Monthly' },
        { label: 'Quarterly', value: 'Quarterly' }
      ]
    },
    {
      key: 'commodityTradeClassification',
      label: 'Commodity Trade Classification',
      options: [
        { label: 'Farmer', value: 'Farmer' },
        { label: 'Trader', value: 'Trader' },
        { label: 'Broker', value: 'Broker' },
        { label: 'Other', value: 'Other' }
      ]
    }
  ];

  // User document upload fields
  const userUploadFields = [
    { label: 'PAN Card PDF', key: 'panCard', required: true },
    { label: 'Aadhaar Card PDF', key: 'aadharCard', required: true },
    { label: 'Election Card PDF', key: 'electionCard', required: false },
    { label: 'Cheque PDF', key: 'cheque', required: true },
    { label: 'Photo PDF', key: 'photo', required: true },
  ];

  // Nominee upload fields for PDF documents
  const nomineeUploadFields = [
    { label: 'Aadhaar Card PDF', key: 'aadharCard', required: true },
    { label: 'PAN Card PDF', key: 'panCard', required: true },
    { label: 'Election Card PDF', key: 'electionCard', required: false },
    { label: 'Photo PDF', key: 'photo', required: true },
  ];

  // Radio button questions
  const radioQuestions = [
    {
      key: 'politicalParty',
      question: 'Are You A Part Of Any Political Party?',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'annualReport',
      question: 'Annual Report Preference:',
      options: [
        { label: 'Physical', value: 'physical' },
        { label: 'Electronic', value: 'electronic' },
        { label: 'Both', value: 'both' }
      ]
    },
    {
      key: 'taxOutsideIndia',
      question: 'Are You Also Paying Tax Outside Of India?',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'accountStatement',
      question: 'Account Statement Requirement:',
      options: [
        { label: 'Annually', value: 'annually' },
        { label: 'As Per SEBI Regulation', value: 'sebi_regulation' },
        { label: 'Daily', value: 'daily' },
        { label: 'Weekly', value: 'weekly' }
      ]
    },
    {
      key: 'electronicMode',
      question: 'I/We Wish To Receive Contract Note and Other Related Reports/Statement/Documents in Electronic Mode:',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'internetTrading',
      question: 'I/We to Avail the Facility of Internet Trading/Wireless Technology:',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'dpCredit',
      question: 'I/We Instruct the DP to Receive Each and Every Credit in My/Our Account:',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'pledgeInstruction',
      question: 'I/We Would Like to Instruct the DP to Accept All the Pledge Instruction in My/Our Account Without Any Other Further Instruction from My/Our End:',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'electionTransaction',
      question: 'I/We Request You to Send Electric Transaction-Cum-Holding Statement to the Registered Email:',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'sebiAction',
      question: 'Details Of Any Action/Proceedings Initiated/Pending/Taken by SEBI/Stock Exchange/Any Other Authority Against the Applicant/Constituent or its Partners/Promoters/Whole Time Directors/Authorized Person in Charge of Dealing in Securities During the Last 3 Years:',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'shareEmailRTA',
      question: 'I/We Would Like to Share Email ID with the RTA:',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    },
    {
      key: 'dividendECS',
      question: 'I/We Wish to Receive Dividend/Interest Directly Into My/Our Bank Account as Given Below ECS:',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' }
      ]
    }
  ];

  // Handle input changes
  const handleChange = (key, value) => {
    setPersonalDetails(prev => ({ ...prev, [key]: value }));
  };

  // Handle radio button changes
  const handleRadioChange = (questionKey, value) => {
    setSecurityQuestions(prev => ({ ...prev, [questionKey]: value }));
  };

  // Handle nominee field changes
  const handleNomineeChange = (key, value) => {
    setNominee(prev => ({ ...prev, [key]: value }));
  };

  // Handle user document upload
  const handleUserDocumentUpload = async (type) => {
    try {
      const result = await pick({
        type: ['application/pdf'],
        allowMultiSelection: false,
        copyTo: 'cachesDirectory',
      });

      if (result && result.length > 0) {
        const pickFile = result[0];
        
        if (!pickFile || !pickFile.size) {
          showError('File Not Saved! Please Try Again..!');
          return;
        }
        
        // Check file size (500KB limit)
        if (pickFile.size > 500 * 1024) {
          showError('File Must Be Under 500KB! Please Try Again..!');
          return;
        }

        // Validate file type
        if (!pickFile.type || !pickFile.type.includes('pdf')) {
          showError('Please Select PDF Only! Please Try Again..!');
          return;
        }

        const fileData = {
          name: pickFile.name,
          uri: pickFile.uri,
          size: pickFile.size,
          type: pickFile.type
        };

        setUserDocuments(prev => ({ ...prev, [type]: fileData }));
        
        showSuccess(`${pickFile.name} Uploaded Successfully`);
      }
    } catch (error) {
      console.warn(error);
      if (error.message.includes('User canceled')) {
        return;
      }
      showError('Failed TO upload File Please Try Again...!')
    }
  };

  // Handle nominee document upload
  const handleNomineeDocumentUpload = async (type) => {
    try {
      const result = await pick({
        type: ['application/pdf'],
        allowMultiSelection: false,
        copyTo: 'cachesDirectory',
      });

      if (result && result.length > 0) {
        const pickFile = result[0];
        
        if (!pickFile || !pickFile.size) {
         showError('File Not Saved! Please Try Again..!');
          return;
        }
        
        // Check file size (500KB limit)
        if (pickFile.size > 500 * 1024) {
          showError('File Must Be Under 500KB! Please Try Again..!');
          return;
        }

        // Validate file type
        if (!pickFile.type || !pickFile.type.includes('pdf')) {
          showError('Please Select PDF Only! Please Try Again..!');
          return;
        }

        const fileData = {
          name: pickFile.name,
          uri: pickFile.uri,
          size: pickFile.size,
          type: pickFile.type
        };

        setNominee(prev => ({
          ...prev,
          nomineeDocuments: {
            ...prev.nomineeDocuments,
            [type]: fileData
          }
        }));
        
        showSuccess(`${pickFile.name} Uploaded Successfully`);
      }
    } catch (error) {
      console.warn(error);
      if (error.message.includes('User canceled')) {
        return;
      }
      showError('Failed TO upload File Please Try Again...!')
    }
  };

  // Open PDF file
  const openPdf = async (uri) => {
    try {
      const supported = await Linking.canOpenURL(uri);
      if (supported) {
        await Linking.openURL(uri);
      } else {
       showError("Can't open file..!")
      }
    } catch (error) {
      console.log("Failed to open pdf", error);
      showError('Failed TO Open File')
    }
  };

  // Custom Radio Button Component
  const RadioButton = ({ selected, onPress, label }) => (
    <TouchableOpacity style={styles.radioContainer} onPress={onPress}>
      <View style={[styles.radioCircle, selected && styles.radioSelected]}>
        {selected && <View style={styles.radioDot} />}
      </View>
      <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
  );

  // Form validation
  const isFormValid = () => {
    const requiredPersonalFields = ['fatherName', 'gender', 'maritalStatus', 'education', 'annualIncome', 'occupation', 'yourNetworth', 'tradingExperience', 'tradingAccountSettlement'];
    const personalFieldsFilled = requiredPersonalFields.every(field => personalDetails[field]);
    
    const requiredRadioFields = Object.keys(securityQuestions);
    const radioFieldsFilled = requiredRadioFields.every(field => securityQuestions[field]);
    
    // Check required user documents
    const requiredUserDocs = userUploadFields.filter(field => field.required);
    const userDocsUploaded = requiredUserDocs.every(field => userDocuments[field.key]);
    
    // If nomination is selected, check required nominee fields
    if (isNominated) {
      const nomineeRequiredFields = ['nomineeName', 'nomineeEmail', 'nomineeDOB', 'nomineeMobileNumber', 'nomineeRelation'];
      const nomineeFieldsFilled = nomineeRequiredFields.every(field => nominee[field]);
      
      // Check required nominee documents
      const requiredNomineeDocs = nomineeUploadFields.filter(field => field.required);
      const nomineeDocsUploaded = requiredNomineeDocs.every(field => nominee.nomineeDocuments[field.key]);
      
      return personalFieldsFilled && radioFieldsFilled && userDocsUploaded && nomineeFieldsFilled && nomineeDocsUploaded;
    }
    
    return personalFieldsFilled && radioFieldsFilled && userDocsUploaded;
  };

  return (
    <ScrollView style={styles.scrollView}>
      <View style={styles.container}>
        <Text style={styles.heading}>Personal And Financial Details</Text>
        <Text style={styles.subheading}>
          SEBI requires these details to complete the verification process
        </Text>
        <TextInput
          placeholder="Father Name *"
          style={styles.input}
          value={personalDetails.fatherName}
          onChangeText={text => handleChange('fatherName', text)}
          placeholderTextColor="#999"
        />

        <TextInput
          placeholder="Password *"
          style={styles.input}
          value={personalDetails.password}
          onChangeText={text => handleChange('password', text)}
          placeholderTextColor="#999"
        />
        {/* Dynamic Picker Rendering */}
        {pickerFields.map(({ key, label, options }) => (
          <View key={key} style={styles.pickerContainer}>
            <Picker
              selectedValue={personalDetails[key]}
              onValueChange={value => handleChange(key, value)}
              style={styles.picker}
            >
              <Picker.Item label={label} value="" color="#999" />
              {options.map(({ label: optionLabel, value }) => (
                <Picker.Item 
                  key={value} 
                  label={optionLabel} 
                  value={value} 
                  color="#333"
                />
              ))}
            </Picker>
          </View>
        ))}

        {/* User Document Upload Section */}
        <Text style={styles.sectionTitle}>Upload Your Documents (PDF Only)</Text>
        {userUploadFields.map(({ label, key, required }) => (
          <View style={styles.uploadCard} key={key}>
            <Text style={styles.uploadLabel}>
              {label} {required && '*'}
            </Text>
            <Text style={styles.uploadNote}>
              Note: Document must be under 500KB and in PDF format
            </Text>
            
            <TouchableOpacity
              onPress={() => handleUserDocumentUpload(key)}
              style={[
                styles.uploadButton, 
                userDocuments[key] && styles.uploadButtonSuccess
              ]}
            >
              <Text style={[
                styles.uploadButtonText,
                userDocuments[key] && styles.uploadButtonTextSuccess
              ]}>
                {userDocuments[key] ? '✓ Uploaded' : 'Upload PDF'}
              </Text>
            </TouchableOpacity>

            {userDocuments[key] && (
              <View style={styles.uploadedFileInfo}>
                <Text style={styles.fileName}>📄 {userDocuments[key].name}</Text>
                <Text style={styles.fileSize}>
                  Size: {(userDocuments[key].size / 1024).toFixed(1)} KB
                </Text>
                <TouchableOpacity 
                  onPress={() => openPdf(userDocuments[key].uri)} 
                  style={styles.openButton}
                >
                  <Text style={styles.openButtonText}>Open PDF</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}

        {/* Nominate Checkbox */}
        <TouchableOpacity 
          onPress={() => setIsNominated(!isNominated)} 
          style={styles.checkboxContainer}
        >
          <View style={[styles.checkbox, isNominated && styles.checkboxSelected]}>
            {isNominated && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkboxLabel}>I wish to nominate someone</Text>
        </TouchableOpacity>

        {/* Nominee Details */}
        {isNominated && (
          <View style={styles.nominateSection}>
            <Text style={styles.sectionTitle}>Nominee Details</Text>
            
            <TextInput
              placeholder="Nominee Name *"
              style={styles.input}
              value={nominee.nomineeName}
              onChangeText={text => handleNomineeChange('nomineeName', text)}
              placeholderTextColor="#999"
            />
            
            <TextInput
              placeholder="Nominee Email *"
              style={styles.input}
              value={nominee.nomineeEmail}
              onChangeText={text => handleNomineeChange('nomineeEmail', text)}
              placeholderTextColor="#999"
              keyboardType="email-address"
            />
            
            <TextInput
              placeholder="Nominee Date of Birth (DD-MM-YYYY) *"
              style={styles.input}
              value={nominee.nomineeDOB}
              onChangeText={text => handleNomineeChange('nomineeDOB', text)}
              placeholderTextColor="#999"
            />
            
            <TextInput
              placeholder="Nominee Mobile Number *"
              style={styles.input}
              value={nominee.nomineeMobileNumber}
              onChangeText={text => handleNomineeChange('nomineeMobileNumber', text)}
              placeholderTextColor="#999"
              keyboardType="phone-pad"
            />

            <TextInput
              placeholder="Nominee Relation *"
              style={styles.input}
              value={nominee.nomineeRelation}
              onChangeText={text => handleNomineeChange('nomineeRelation', text)}
              placeholderTextColor="#999"
            />

            {/* Nominee Document Upload Section */}
            <Text style={styles.sectionTitle}>Upload Nominee Documents (PDF Only)</Text>
            {nomineeUploadFields.map(({ label, key, required }) => (
              <View style={styles.uploadCard} key={key}>
                <Text style={styles.uploadLabel}>
                  {label} {required && '*'}
                </Text>
                <Text style={styles.uploadNote}>
                  Note: Document must be under 500KB and in PDF format
                </Text>
                
                <TouchableOpacity
                  onPress={() => handleNomineeDocumentUpload(key)}
                  style={[
                    styles.uploadButton, 
                    nominee.nomineeDocuments[key] && styles.uploadButtonSuccess
                  ]}
                >
                  <Text style={[
                    styles.uploadButtonText,
                    nominee.nomineeDocuments[key] && styles.uploadButtonTextSuccess
                  ]}>
                    {nominee.nomineeDocuments[key] ? '✓ Uploaded' : 'Upload PDF'}
                  </Text>
                </TouchableOpacity>

                {nominee.nomineeDocuments[key] && (
                  <View style={styles.uploadedFileInfo}>
                    <Text style={styles.fileName}>📄 {nominee.nomineeDocuments[key].name}</Text>
                    <Text style={styles.fileSize}>
                      Size: {(nominee.nomineeDocuments[key].size / 1024).toFixed(1)} KB
                    </Text>
                    <TouchableOpacity 
                      onPress={() => openPdf(nominee.nomineeDocuments[key].uri)} 
                      style={styles.openButton}
                    >
                      <Text style={styles.openButtonText}>Open PDF</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Radio Questions */}
        <Text style={styles.sectionTitle}>Additional Information</Text>
        {radioQuestions.map(({ key, question, options }) => (
          <View key={key} style={styles.questionContainer}>
            <Text style={styles.questionText}>{question}</Text>
            <View style={styles.optionsContainer}>
              {options.map(({ label, value }) => (
                <RadioButton
                  key={value}
                  selected={securityQuestions[key] === value}
                  onPress={() => handleRadioChange(key, value)}
                  label={label}
                />
              ))}
            </View>
          </View>
        ))}

        {/* Submit Button */}
        <TouchableOpacity 
          onPress={handleSubmit} 
          style={[
            styles.submitButton,
            !isFormValid() && styles.submitButtonDisabled
          ]}
          disabled={!isFormValid()}
        >
          <Text style={styles.submitButtonText}>
            {isFormValid() ? 'Submit Application' : 'Please Complete All Fields'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          Note: The unused funds in your trading account will be transferred to your bank account on the first Friday of the month/quarter.
        </Text>
      </View>
    </ScrollView>
  );
};

export default AdditionalDetails;

const primary = '#383581';
const styles = StyleSheet.create({
  scrollView: {
    backgroundColor: '#f5f5f5',
  },
  container: {
    padding: 16,
    margin: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    color: '#333',
    textAlign: 'center',
  },
  subheading: {
    fontSize: 14,
    marginBottom: 24,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: '#fafafa',
    color: '#333'
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    marginBottom: 16,
    backgroundColor: '#fafafa',
  },
  picker: {
    height: 50,
    color: '#333',
  },
  
  // Checkbox Styles
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: primary,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderRadius: 4,
  },
  checkboxSelected: {
    backgroundColor: primary,
  },
  checkmark: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  
  // Nominee Section
  nominateSection: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
    marginTop: 8,
  },
  
  // Upload Card Styles
  uploadCard: {
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  uploadLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
    fontWeight: '600',
  },
  uploadNote: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  
  // Upload Button Styles
  uploadButton: {
    backgroundColor: secondary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  uploadButtonSuccess: {
    backgroundColor: success,
    shadowColor: success,
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  uploadButtonTextSuccess: {
    color: '#fff',
  },
  
  // Uploaded File Info Styles
  uploadedFileInfo: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: success,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  fileSize: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  
  // Open PDF Button Styles
  openButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  openButtonText: {
    color: primary,
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Radio Button Styles
  questionContainer: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
    lineHeight: 22,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  radioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 8,
    paddingVertical: 4,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: primary,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  radioSelected: {
    backgroundColor: primary,
    borderColor: primary,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  radioLabel: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  
  // Submit Button Styles
  submitButton: {
    backgroundColor: primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 24,
    shadowColor: primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
    shadowColor: '#ccc',
    shadowOpacity: 0.1,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  
  // Footer Note
  footerNote: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
    fontStyle: 'italic',
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: warning,
  },
});