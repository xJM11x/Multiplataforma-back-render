import bcrypt from 'bcrypt'

import { User } from '../models/index.js'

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

  return await User.findOneAndUpdate(
    { plate: id, isActive: true },
    userData,
    { new: true } // Return the updated document
  )
}

const disableUser = async id => {
  return await User.findOneAndUpdate(
    { plate: id, isActive: true },
    { isActive: false }
  )
}

export default { create, getAllWithRole, getById, update , disableUser};
