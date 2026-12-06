import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../../../services/authAPI';
import { AiOutlineCaretDown } from "react-icons/ai"
import ConfirmationModal from '../../common/ConfirmationModal'
const ProfileDropDown = () => {

  const {user} = useSelector((state)=>state.profile)
  const location=useLocation();
  const current= location.pathname.split('/')[1];
  const [dropdown,setDropdown]= useState(false);
  const [confirmationModal,setConfirmationModal]= useState(null)
  const dispatch=useDispatch();
  const navigate=useNavigate();

  return (
    <>
    <div className='relative transition-all duration-300'>
      <button
        type="button"
        aria-label="Open account menu"
        aria-expanded={dropdown}
        onClick={()=>setDropdown((isOpen)=>!isOpen)}
        className="flex min-h-11 min-w-11 items-center justify-center gap-x-1 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50"
      >
        {user && (
          <>
            <img src={user.image} alt="" className='h-10 w-10 rounded-full object-cover'/>
            <AiOutlineCaretDown aria-hidden="true" className="text-sm text-richblack-100" />
          </>
        )}
      </button>
      {
        dropdown ? 
        (<div className={`absolute right-0 top-full z-[1000] mt-2 flex min-w-40 flex-col overflow-hidden rounded-md border border-richblack-600 text-sm text-richblack-200 shadow-xl ${current==='about'? "bg-richblack-900": "bg-richblack-800"}`}>
            <Link to="/dashboard/my-profile" onClick={()=>setDropdown(false)} className='w-full border-b border-richblack-700 px-4 py-3 transition-colors hover:bg-richblack-700 hover:text-richblack-5'>
              Dashboard
            </Link>
            <button
              type="button"
              onClick={()=>{
                setDropdown(false)
                setConfirmationModal({
                  text1:"Log out?",
                  text2:"Are you sure you want to log out of your account?",
                  btn1Text:"Log out",
                  btn2Text:"Cancel",
                  btn1Handler:()=>{
                    setConfirmationModal(null)
                    dispatch(logout(navigate))
                  },
                  btn2Handler:()=>setConfirmationModal(null),
                })
              }}
              className='w-full px-4 py-3 text-left transition-colors hover:bg-richblack-700 hover:text-richblack-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-50'
            >
              Log out
            </button>
        </div>) 
        :null
      }
    </div>
    {confirmationModal && <ConfirmationModal modalData={confirmationModal} />}
    </>

  )
}

export default ProfileDropDown