import React, { useState } from 'react'
import { sidebarLinks } from '../../../data/dashboard-links'
import { logout } from '../../../services/authAPI'
import { useDispatch, useSelector } from 'react-redux'
import SidebarLinks from './SidebarLinks'
import { useNavigate } from 'react-router-dom'
import { VscSignOut } from 'react-icons/vsc'
import ConfirmationModal from '../../common/ConfirmationModal'
const SIdebar = () => {

    const dispatch=useDispatch();
    const navigate=useNavigate();
    const [confirmationModal,setConfirmationModal]= useState(null)
    const {user,loading:profileLoading}=useSelector((state)=>state.profile);
    const {loading: authLoading} = useSelector((state)=>state.auth);
    if(profileLoading || authLoading) {
        return(
            <div className='mt-10'>Loading...</div>
        )
    }
  return (
    <aside className='flex w-16 shrink-0 self-stretch border-r border-r-richblack-700 bg-richblack-800 sm:w-[220px]'>
        <div className='flex min-h-[calc(100vh-3.5rem)] h-full w-full flex-col py-8'>
            <div className='flex w-full flex-col'>
                {
                   sidebarLinks.map((link, index) =>{
                    if(link.type && user?.accountType !== link.type) return null; //conditional rendering
                    return(
                            <SidebarLinks key={link.id} link={link} iconName={link.icon}  />
                    )
                   })
                }

            </div>

            <div className='mx-auto mt-6 mb-6 h-px w-10/12 bg-richblack-500'></div>
            <div className='flex flex-col'>
                <SidebarLinks
                link={{name:"Settings",path:"/dashboard/settings"}} iconName={"VscSettingsGear"}
                />
                <button
                    type="button"
                    aria-label="Log out"
                    onClick={()=>setConfirmationModal({
                        text1:"Log out?",
                        text2:"Are you sure you want to log out of your account?",
                        btn1Text:"Log out",
                        btn2Text:"Cancel",
                        btn1Handler:()=>{
                            setConfirmationModal(null)
                            dispatch(logout(navigate))
                        },
                        btn2Handler:()=>setConfirmationModal(null),
                    })}
                    className='w-full text-left text-sm font-medium text-richblack-300 transition-colors hover:text-richblack-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-50'
                > 
                    <span className='flex items-center gap-x-3 px-4 py-3 sm:px-8'>
                        <VscSignOut className='shrink-0 text-lg'/>
                        <span className="hidden sm:inline">Log out</span>
                    </span>
                </button>
            </div>
        </div>
        {confirmationModal && <ConfirmationModal modalData={confirmationModal}/> }
    </aside>
  )
}

export default SIdebar