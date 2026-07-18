const express = require("express");
const { submitContact, getMessages } = require("../controllers/contactController");
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

const router = express.Router();

router.post("/", submitContact);
router.get("/", protect, admin, getMessages);

module.exports = router;
