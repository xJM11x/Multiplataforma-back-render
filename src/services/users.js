const bcrypt = require('bcrypt')

const { User } = require('../models')

//CRUD user petitions to save in the database

const create = async user => {
  const hashedPassword = await bcrypt.hash(user.password, 10)
  const newUser = new User({ ...user, password: hashedPassword })

  console.log(newUser)
  return await newUser.save()
}

const getAllWithRole = async role => {
  return await User.find({ role, isActive: true })
}

const getById = async id => {
  return await User.findOne({ plate: id, isActive: true })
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
  update,
  disableUser
}
