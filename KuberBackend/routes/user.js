// routes/user.js - Fixed version
const express = require('express');
const router = express.Router();
const User = require('../models/user'); // Make sure path is correct
const user = require('../models/user');

// ✅ FIXED: Validation functions with correct field names
const validateRequiredFields = (data) => {
  const requiredFields = [
    'UserID', 'Name', 'Email', 'MobileNumber', 'FatherName', 'Gender',
    'MaritalStatus', 'Education', 'AnnualIncome', 'Occupation',
    'YourNetworth', 'TradingExperience'
  ];
  const missingFields = requiredFields.filter(field => !data[field]);
  return missingFields;
};

const validateSecurityQuestions = (securityQuestions) => {
  if (!securityQuestions) {
    return ['SecurityQuestions object is required'];
  }

  const requiredQuestions = [
    'PoliticalParty', 'AnnualReport', 'TaxOutsideIndia', 'AccountStatement',
    'ElectronicMode', 'InternetTrading', 'DPCredit', 'PledgeInstruction',
    'ElectionTransaction', 'SebiAction', 'ShareEmailRTA', 'DividendECS'
  ];

  const missingQuestions = requiredQuestions.filter(field => !securityQuestions[field]);
  return missingQuestions;
};

// ✅ FIXED: Create user endpoint
router.post('/', async (req, res) => {
  try {
    console.log('📝 Received user data:', JSON.stringify(req.body, null, 2));

    // Validate required fields
    const missingFields = validateRequiredFields(req.body);
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // Validate security questions
    const missingQuestions = validateSecurityQuestions(req.body.SecurityQuestions);
    if (missingQuestions.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required security questions: ${missingQuestions.join(', ')}`
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [
        { UserID: req.body.UserID },
        { Email: req.body.Email }
      ]
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User already exists with this UserID or Email'
      });
    }

    // Create new user
    const user = new User(req.body);
    const savedUser = await user.save();

    console.log('✅ User saved successfully:', savedUser.UserID);

    // Prepare response without sensitive data
    const responseUser = {
      UserID: savedUser.UserID,
      Name: savedUser.Name,
      Email: savedUser.Email,
      createdAt: savedUser.createdAt,
    };

    res.status(201).json({
      success: true,
      message: 'User saved successfully',
      user: responseUser
    });

  } catch (error) {
    console.error('❌ Error saving user:', error);

    // Handle MongoDB duplicate key errors
    if (error.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern)[0];
      return res.status(409).json({
        success: false,
        message: `User with this ${duplicateField} already exists`
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validationErrors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error while saving user'
    });
  }
});

// ✅ FIXED: Get all users
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const users = await User.find()
      .select('-SecurityQuestions -UserDocuments -Nominee.NomineeDocuments')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments();

    res.json({
      success: true,
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users'
    });
  }
});

// ✅ FIXED: Get user by UserID
router.get('/userId/:userID', async (req, res) => {
  try {
    const user = await User.findOne({ UserID: req.params.userID })
      .select('-SecurityQuestions');

    if (!user) {
      console.log('User not found');
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('❌ Error fetching user:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user'
    });
  }
});

router.put('/:userID', async (req, res) => {
  try {
    const { userID } = req.params;
    const updateFields = {};
    const validExperiences = ['No Experience', 'Less than 1 Year', '1-3 Years', 'More than 3 Years'];
    if (!validExperiences.includes(req.body.TradingExperience)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid trading experience value'
      });
    }
    updateFields.TradingExperience = req.body.TradingExperience;
    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update'
      });
    }
    const updatedUser = await User.findOneAndUpdate(
      { UserID: userID },
      { $set: updateFields },
      { new: true, runValidators: true, lean: false }
    ).select('-SecurityQuestions');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('❌ Error updating user:', error);

    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validationErrors
      });
    }

    // Handle cast errors
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid data format provided'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating user'
    });
  }
});

router.put('/password/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const newPassword = req.body.Paasword;

    const updatePassword = await user.findByIdAndUpdate(
      { UserID: userId },
      { $set: newPassword },
      { new: true, runValidators: true, lean: true }
    ).select('-SecurityQuestion');

    if (!updatePassword) {
      return res.status(404).json({
        success: false,
        message: 'Password is not updated'
      });
    }
    else {
      return res.json({
        success: false,
        message: 'Password is not updated'
      });
    }
  } catch (error) {
    return res.status(404).json({
      success:false,
      message:'Password is not selected'
    })
  }

})

// ✅ FIXED: Delete user
router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user'
    });
  }
});

module.exports = router;