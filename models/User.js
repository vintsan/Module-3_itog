const mongoose = require('mongoose');

const UserSchema = mongoose.Schema({
  login: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  registered_at: {
    type: Date,
    default: Date.now
  },
  role: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    required: true
  }
});

const User = mongoose.model('User', UserSchema);

module.exports = User;
