const bcrypt = require('bcrypt')

const { User } = require('../models')
const jwt = require('jsonwebtoken')
const { JWT_SECRET } = require('../config')

//CRUD user petitions to save in the database

const create = async user => {
  const hashedPassword = await bcrypt.hash(user.password, 10)
  const newUser = new User({ ...user, password: hashedPassword })
  const payload = {sub: newUser._id, newUser}
  console.log(newUser)
  await newUser.save()
  
  const accessToken = jwt.sign(payload, JWT_SECRET, {expiresIn: "1d"})
  const credentials = {
    user: newUser,
    accessToken
  }
  return credentials;
}

const getAllWithRole = async role => {
  return await User.find({ role, isActive: true })
}

const getById = async id => {
  return await User.findOne({ _id: id, isActive: true })
}

const getByPlate = async (plate) => {
  return await User.findOne({ plate: plate, isActive: true});  
}

const update = async (id, userData) => {
  let newUserData
  if (userData.password) {
    const hashedPassword = await bcrypt.hash(userData.password, 10)
    newUserData = new User({ ...userData, password: hashedPassword })
  }
  newUserData = { ...userData }

  return await User.findOneAndUpdate(
    { plate: id, isActive: true },
    newUserData,
    { new: true } // Return the updated document
  )
}

const disableUser = async id => {
  return await User.findOneAndUpdate(
    { plate: id, isActive: true },
    { isActive: false }
  )
}

module.exports = {
  create,
  getAllWithRole,
  getById,
  getByPlate,
  update,
  disableUser
}
