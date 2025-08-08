// models/user.js - Fixed version
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    UserID: { type: String, required: true, unique: true }, // Fixed field name and added validation
    Name: { type: String, required: true },
    Email: { type: String, required: true },
    MobileNumber: { type: String, required: true }, // Changed to String for better handling
    FatherName: { type: String, required: true },
    Gender: { type: String, required: true },
    MaritalStatus: { type: String, required: true },
    Education: { type: String, required: true }, // You might want to rename this to "Education"
    AnnualIncome: { type: String, required: true }, // Fixed field name to match frontend
    Occupation: { type: String, required: true },
    YourNetworth: { type: String, required: true }, // Fixed field name to match frontend
    TradingExperience: { type: String, required: true },
    Password:{type:String,required:true},
    CommodityTradeClassification: String,
    TradingAccountSettlement: String,
    UserDocuments: {
        PanCard: {
            name: String,
            uri: String,
            size: Number,
            type: { type: String, default: 'application/pdf' },
        },
        AadharCard: {
            name: String,
            uri: String,
            size: Number,
            type: { type: String, default: 'application/pdf' },
        },
        ElectionCard: {
            name: String,
            uri: String,
            size: Number,
            type: { type: String, default: 'application/pdf' },
        },
        Cheque: {
            name: String,
            uri: String,
            size: Number,
            type: { type: String, default: 'application/pdf' },
        },
        Photo: {
            name: String,
            uri: String,
            size: Number,
            type: { type: String, default: 'application/pdf' },
        },
    },
    SecurityQuestions: {
        PoliticalParty: { type: String, required: true },
        AnnualReport: { type: String, required: true },
        TaxOutsideIndia: { type: String, required: true },
        AccountStatement: { type: String, required: true },
        ElectronicMode: { type: String, required: true },
        InternetTrading: { type: String, required: true },
        DPCredit: { type: String, required: true },
        PledgeInstruction: { type: String, required: true },
        ElectionTransaction: { type: String, required: true }, // Fixed field name
        SebiAction: { type: String, required: true },
        ShareEmailRTA: { type: String, required: true },
        DividendECS: { type: String, required: true },
    },
    Nominee: {
        isNominated: { type: Boolean, default: false },
        NomineeName: String,
        NomineeEmail: String,
        NomineeDOB: String,
        NomineeMobileNumber: String,
        NomineeRelation: String,

        NomineeDocuments: {
            AdharCard: {
                name: String,
                uri: String,
                size: Number,
                type: String
            },
            Pancard: {
                name: String,
                uri: String,
                size: Number,
                type: String
            },
            ElectionCard: {
                name: String,
                uri: String,
                size: Number,
                type: String
            },
            Photo: {
                name: String,
                uri: String,
                size: Number,
                type: String
            }
        }
    }
}, {
    timestamps: true // Adds createdAt and updatedAt fields automatically
});
UserSchema.index({ UserID: 1 }); 
UserSchema.index({Email:1});
module.exports = mongoose.model('User', UserSchema);