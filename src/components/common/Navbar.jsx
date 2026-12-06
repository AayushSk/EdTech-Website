import React, { useEffect, useState } from 'react'
import { Link, matchPath, useLocation } from 'react-router-dom'

import Logo from "../../assets/Logo/Logo-Full-Light.png"
import { NavbarLinks } from "../../data/navbar-links"
import { useSelector } from 'react-redux'
import { HiOutlineShoppingCart } from "react-icons/hi"
import { FiMenu, FiX } from "react-icons/fi"
import ProfileDropDown from '../core/Auth/ProfileDropDown'
import { apiConnector } from '../../services/apiconnector'
import { categories } from '../../services/apis'
import { AiOutlineDown } from "react-icons/ai"
import { normalizeCategorySlug } from '../../utils/categorySlug'

const defaultSubLinks = [
  { name: 'AI/ML' },
  { name: 'DSA' },
  { name: 'Operating Systems' },
  { name: 'Networking' },
  { name: 'WEB-DEV' },
]

const Navbar = () => {
  const { isAuthenticated } = useSelector((state) => state.auth)
  const { user } = useSelector((state) => state.profile)
  const { totalItems } = useSelector((state) => state.cart)
  const [subLinks, setSubLinks] = useState(defaultSubLinks)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileCatalogOpen, setMobileCatalogOpen] = useState(false)

  const location = useLocation()

  useEffect(() => {
    const fetchSublinks = async () => {
      try {
        const result = await apiConnector('GET', categories.CATEGORIES_API)
        if (result?.data?.data && result.data.data.length > 0) {
          setSubLinks(result.data.data)
        }
      } catch (error) {
        // Fall back to defaultSubLinks if API call fails
      }
    }
    fetchSublinks()
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
    setMobileCatalogOpen(false)
  }, [location.pathname])

  const matchRoute = (route) => {
    return matchPath({ path: route }, location.pathname)
  }

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
    setMobileCatalogOpen(false)
  }

  const renderCartLink = () => (
    <Link
      to="/dashboard/cart"
      aria-label={`Shopping cart${totalItems > 0 ? `, ${totalItems} items` : ""}`}
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-2xl text-richblack-25 transition-colors hover:bg-richblack-700 hover:text-yellow-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50"
    >
      <HiOutlineShoppingCart aria-hidden="true" />
      {totalItems > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-yellow-50 px-1 text-xs font-bold leading-none text-richblack-900 ring-2 ring-richblack-900"
        >
          {totalItems > 99 ? "99+" : totalItems}
        </span>
      )}
    </Link>
  )

  return (
    <header className="relative z-50 border-b border-richblack-700">
      <div className="mx-auto flex w-11/12 max-w-maxContent flex-wrap items-center justify-between py-2 md:h-14 md:flex-nowrap md:py-0">
        {/* logo */}
        <Link to="/" aria-label="StudyNotion home" onClick={closeMobileMenu}>
          <img src={Logo} alt="StudyNotion" width={160} height={42} className="w-32 sm:w-40" />
        </Link>

        {/* nav link */}
        <nav aria-label="Primary navigation" className="hidden md:block">
          <ul className="flex items-center gap-x-6 text-richblack-25">
            {NavbarLinks.map((element, index) => {
              return (
                <li key={index}>
                  {element.title === 'Catalog' ? (
                    <div className="group relative">
                      <button
                        type="button"
                        aria-haspopup="true"
                        className="flex items-center gap-x-2 py-4 text-richblack-25 transition-colors hover:text-yellow-25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50"
                      >
                        <span>{element.title}</span>
                        <AiOutlineDown aria-hidden="true" className="text-sm" />
                      </button>
                      <div className="invisible absolute left-1/2 top-full z-[1000] w-64 -translate-x-1/2 rounded-md bg-richblack-5 p-2 text-sm text-richblack-900 opacity-0 shadow-xl transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                        <div className="absolute left-1/2 top-0 -z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-sm bg-richblack-5" />
                        {subLinks.length > 0 ? (
                          subLinks.map((subLink, subIndex) => (
                            <Link
                              to={`/catalog/${normalizeCategorySlug(subLink.name)}`}
                              key={subIndex}
                              className="block rounded-md px-3 py-2.5 transition-colors hover:bg-richblack-50 focus-visible:bg-richblack-50 focus-visible:outline-none"
                            >
                              {subLink.name}
                            </Link>
                          ))
                        ) : (
                          <div>No categories</div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <Link to={element.path}>
                      <p
                        className={`${matchRoute(element.path)
                          ? "text-yellow-25"
                          : "text-richblack-25"
                          } hover:text-yellow-25`}
                      >
                        {element.title}
                      </p>
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </nav>
        {/* login/signup/dashboard */}
        <div className="hidden items-center gap-x-4 md:flex">
          {user && user?.accountType !== "Instructor" && (
            renderCartLink()
          )}
          {!isAuthenticated && (
            <Link to="/login">
              <div className="rounded-lg border border-richblack-700 bg-richblack-800 px-3 py-2 text-richblack-100 transition-colors duration-200 hover:bg-richblack-700">
                Log in
              </div>
            </Link>
          )}
          {!isAuthenticated && (
            <Link to="/signup">
              <div className="rounded-lg border border-richblack-700 bg-richblack-800 px-3 py-2 text-richblack-100 transition-colors duration-200 hover:bg-richblack-700">
                Sign up
              </div>
            </Link>
          )}
          {isAuthenticated && <ProfileDropDown />}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          {user && user?.accountType !== "Instructor" && renderCartLink()}
          {isAuthenticated && <ProfileDropDown />}
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-controls="mobile-primary-navigation"
            aria-expanded={mobileMenuOpen}
            onClick={() => {
              setMobileMenuOpen((isOpen) => !isOpen)
              setMobileCatalogOpen(false)
            }}
            className="flex h-11 w-11 items-center justify-center rounded-md text-2xl text-richblack-25 transition-colors hover:bg-richblack-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50"
          >
            {mobileMenuOpen ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-primary-navigation"
            aria-label="Mobile navigation"
            className="mt-2 w-full border-t border-richblack-700 py-3 md:hidden"
          >
            <ul className="flex flex-col gap-1 text-richblack-25">
              {NavbarLinks.map((element) => (
                <li key={element.title}>
                  {element.title === "Catalog" ? (
                    <>
                      <button
                        type="button"
                        aria-expanded={mobileCatalogOpen}
                        onClick={() => setMobileCatalogOpen((isOpen) => !isOpen)}
                        className="flex min-h-11 w-full items-center justify-between rounded-md px-3 text-left transition-colors hover:bg-richblack-700"
                      >
                        <span>{element.title}</span>
                        <AiOutlineDown
                          aria-hidden="true"
                          className={`text-sm transition-transform ${mobileCatalogOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      {mobileCatalogOpen && (
                        <ul className="ml-3 max-h-56 overflow-y-auto border-l border-richblack-600 pl-3">
                          {subLinks.map((subLink) => (
                            <li key={subLink._id || subLink.name}>
                              <Link
                                to={`/catalog/${normalizeCategorySlug(subLink.name)}`}
                                onClick={closeMobileMenu}
                                className="flex min-h-11 items-center rounded-md px-3 text-sm text-richblack-100 transition-colors hover:bg-richblack-700 hover:text-richblack-5"
                              >
                                {subLink.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <Link
                      to={element.path}
                      onClick={closeMobileMenu}
                      className={`flex min-h-11 items-center rounded-md px-3 transition-colors hover:bg-richblack-700 hover:text-yellow-25 ${
                        matchRoute(element.path) ? "text-yellow-25" : ""
                      }`}
                    >
                      {element.title}
                    </Link>
                  )}
                </li>
              ))}
              {!isAuthenticated && (
                <>
                  <li>
                    <Link
                      to="/login"
                      onClick={closeMobileMenu}
                      className="flex min-h-11 items-center rounded-md px-3 transition-colors hover:bg-richblack-700"
                    >
                      Log in
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/signup"
                      onClick={closeMobileMenu}
                      className="flex min-h-11 items-center rounded-md px-3 transition-colors hover:bg-richblack-700"
                    >
                      Sign up
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
        )}
      </div>
    </header>
  )
}

export default Navbar