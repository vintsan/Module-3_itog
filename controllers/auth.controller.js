const User = require('../models/User');
const Role = require('../models/Role');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../constants');

async function registerUser(login, password) {
  const existing = await User.findOne({ login });

  if (existing) {
    throw new Error('Такой логин уже занят');
  }

  const readerRole = await Role.findOne({ name: 'Читатель' });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    login,
    password: passwordHash,
    registered_at: new Date(),
    role: readerRole._id
  });

  return {
    id: user._id,
    login: user.login,
    roleId: readerRole._id
  };
}

async function loginUser(login, password) {
  const user = await User.findOne({ login }).populate('role');

  if (!user) {
    throw new Error('Неверный логин или пароль');
  }

  const isPasswordCorrect = await bcrypt.compare(password, user.password);

  if (!isPasswordCorrect) {
    throw new Error('Неверный логин или пароль');
  }

  return jwt.sign(
    { id: user._id, login: user.login, roleId: user.role._id },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

module.exports = { registerUser, loginUser };
