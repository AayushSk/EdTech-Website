import React, { useEffect, useRef, useState } from 'react'

const RequirementField = ({
    name,
    id = name,
    label,
    register,
    errors,
    setValue,
}) => {
    const [requirement, setRequirement] = useState("")
    const [requirementList, setRequirementList] = useState([])
    const initialized = useRef(false)

    const handleAddRequirement = () => {
        const newRequirement = requirement.trim()
        if (!newRequirement) return

        setRequirementList((currentRequirements) =>
            currentRequirements.includes(newRequirement)
                ? currentRequirements
                : [...currentRequirements, newRequirement]
        )
        setRequirement("")
    }

    const handleRemoveRequirement = (index) => {
        setRequirementList((currentRequirements) =>
            currentRequirements.filter((_, currentIndex) => currentIndex !== index)
        )
    }

    const handleKeyDown = (event) => {
        if (event.key === "Enter") {
            event.preventDefault()
            handleAddRequirement()
        }
    }

    useEffect(() => {
        register(name, {
            required: true,
            validate: (value) => Array.isArray(value) && value.length > 0,
        })
    }, [name, register])

    useEffect(() => {
        setValue(name, requirementList, {
            shouldValidate: initialized.current,
        })
        initialized.current = true
    }, [name, requirementList, setValue])

    return (
        <div className="flex flex-col space-y-3">
            <label className="text-sm text-richblack-5" htmlFor={id}>
                {label} <sup className="text-pink-200">*</sup>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
                <input
                    type="text"
                    name={name}
                    id={id}
                    value={requirement}
                    onChange={(event) => setRequirement(event.target.value)}
                    onKeyDown={handleKeyDown}
                    aria-invalid={Boolean(errors[name])}
                    aria-describedby={errors[name] ? `${id}-error` : undefined}
                    className="form-style w-full"
                    placeholder="Add a requirement or instruction"
                />
                <button
                    type="button"
                    onClick={handleAddRequirement}
                    className="shrink-0 rounded-lg bg-yellow-50 px-5 py-2 font-semibold text-richblack-900 transition-colors hover:bg-yellow-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50"
                >
                    Add requirement
                </button>
            </div>
            {requirementList.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                    {requirementList.map((req, index) => (
                        <li
                            key={`${req}-${index}`}
                            className="flex items-center gap-2 rounded-full border border-richblack-600 bg-richblack-700 px-3 py-1.5 text-sm text-richblack-25"
                        >
                            <span>{req}</span>
                            <button
                                type="button"
                                onClick={() => handleRemoveRequirement(index)}
                                aria-label={`Remove requirement: ${req}`}
                                className="rounded-full p-0.5 text-richblack-300 transition-colors hover:text-pink-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-50"
                            >
                                <span aria-hidden="true">&times;</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {errors[name] && (
                <span
                    id={`${id}-error`}
                    role="alert"
                    className="text-xs tracking-wide text-pink-200"
                >
                    {label} is required
                </span>
            )}
        </div>
    )
}

export default RequirementField