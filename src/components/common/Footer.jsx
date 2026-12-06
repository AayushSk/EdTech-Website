import { AiFillGoogleCircle, AiFillTwitterCircle } from "react-icons/ai"
import { BiLogoFacebookCircle } from "react-icons/bi"
import { BsYoutube } from "react-icons/bs"
import { Link } from "react-router-dom"

import Logo from "../../assets/Logo/Logo-Full-Light.png"

const linkGroups = [
  {
    title: "Explore",
    links: [
      { title: "Home", to: "/" },
      { title: "Course catalog", to: "/catalog" },
    ],
  },
  {
    title: "StudyNotion",
    links: [
      { title: "About us", to: "/about" },
      { title: "Contact us", to: "/contact" },
    ],
  },
  {
    title: "Your account",
    links: [
      { title: "Sign in", to: "/login" },
      { title: "Create an account", to: "/signup" },
    ],
  },
]

const socialLinks = [
  { label: "Facebook", Icon: BiLogoFacebookCircle },
  { label: "Google", Icon: AiFillGoogleCircle },
  { label: "Twitter", Icon: AiFillTwitterCircle },
  { label: "YouTube", Icon: BsYoutube },
]

export default function Footer() {
  return (
    <footer className="mt-auto w-full border-t border-richblack-700 bg-richblack-800 text-richblack-300">
      <div className="mx-auto w-11/12 max-w-maxContent py-8 sm:py-12">
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-[minmax(0,1.4fr)_2fr]">
          <div className="flex min-w-0 flex-col items-start gap-4">
            <Link to="/" aria-label="StudyNotion home">
              <img src={Logo} alt="StudyNotion" className="w-40" />
            </Link>
            <p className="max-w-sm text-sm leading-6">
              Learn practical skills with courses designed to help you keep growing.
            </p>
            <div id="social-links" className="flex items-center gap-3 text-xl">
              {socialLinks.map(({ label, Icon }) => (
                <a
                  key={label}
                  href="#social-links"
                  aria-label={label}
                  className="rounded-full transition-colors hover:text-yellow-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-50"
                >
                  <Icon aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 sm:gap-8"
          >
            {linkGroups.map((group) => (
              <div key={group.title}>
                <h2 className="font-semibold text-richblack-5">{group.title}</h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {group.links.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className="transition-colors hover:text-yellow-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-50"
                      >
                        {link.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-richblack-700 pt-5 text-xs leading-5 sm:mt-10 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} StudyNotion. All rights reserved.</p>
          <p>Learn at your own pace, from anywhere.</p>
        </div>
      </div>
    </footer>
  )
}