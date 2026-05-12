const User = require('../models/User');
const Role = require('../models/Role');

async function getUsers() {
  const users = await User.find()
    .populate('role', 'name')
    .sort({ registered_at: -1 })
    .lean();

  return users.map(u => ({
    _id: u._id.toString(),
    login: u.login,
    registered_at: u.registered_at,
    role_id: u.role._id.toString(),
    role_name: u.role.name
  }));
}

async function getRoles() {
  const roles = await Role.find().lean();
  return roles.map(r => ({
    _id: r._id.toString(),
    name: r.name
  }));
}

async function updateUserRole(userId, roleId) {
  await User.findByIdAndUpdate(userId, { role: roleId });
}

async function deleteUser(userId) {
  await User.findByIdAndDelete(userId);
}

module.exports = { getUsers, getRoles, updateUserRole, deleteUser };
