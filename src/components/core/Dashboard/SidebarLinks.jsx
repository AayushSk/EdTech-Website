import React from 'react'
import * as Icons from "react-icons/vsc"
import { NavLink, matchPath, useLocation } from 'react-router-dom';

const SidebarLinks = ({ link, iconName }) => {
    const Icon = Icons[iconName];
    const location = useLocation();

    const matchRoute = (route) => {
        return matchPath({ path: route }, location.pathname)
    }

    return (
        <NavLink
            to={link.path}
            aria-label={link.name}
            className={`relative px-5 py-3 text-sm font-medium transition-colors sm:px-8 ${matchRoute(link.path) ? "bg-yellow-700" : "bg-opacity-0"}`}
        >
            <span className={`absolute left-0 top-0 h-full w-[0.2rem] bg-yellow-50 ${matchRoute(link.path) ? "opacity-100" : "opacity-0"}`}></span>

            <div className={` flex items-center gap-x-2 ${matchRoute(link.path) ? "text-yellow-50" : "text-richblack-50"}`}>
                {Icon && <Icon className="text-lg" />}
                <span className="hidden sm:inline">{link.name}</span>

            </div>
        </NavLink>
    )
}

export default SidebarLinks