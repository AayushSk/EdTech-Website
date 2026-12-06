import React, { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import IconBtn from '../../../../common/IconBtn';
import { CiCirclePlus } from "react-icons/ci";
import { useDispatch, useSelector } from 'react-redux';
import { MdNavigateNext } from "react-icons/md";
import NestedView from './NestedView';
import { setCourse, setEditCourse, setStep } from '../../../../../slices/courseSlice';
import toast from 'react-hot-toast';
import { createSection, updateSection } from '../../../../../services/courseDetailsAPI';
// import Section from '../../../../../../server/models/Section';
const CourseBuilderForm = () => {

  const { register, handleSubmit, setValue, formState: { errors } } = useForm();
  const [editSectionName, setEditSectionName] = useState(null);
  const { course } = useSelector((state) => state.course)
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);

  const cancelEdit = () => {
    setEditSectionName(null);
    setValue("sectionName", "");
  }

  const goBack = () => {
    dispatch(setStep(1));
    dispatch(setEditCourse(true));
  }

  const goToNext = () => {
    if (course.courseContent.length === 0) {
      toast.error("Please add atleast one section");
      return;
    }
    if (course.courseContent.some((section) => section.subSection.length === 0)) {
      toast.error("Please add atleast one lecture in each section");
      return;
    }
    // if everything is good,
    dispatch(setStep(3));
  }

  const onSubmit = async (data) => {
    if (loadingRef.current) return

    loadingRef.current = true
    setLoading(true);
    try {
      let result;

      if (editSectionName) {
        result = await updateSection({
          sectionName: data.sectionName,
          sectionId: editSectionName,
          courseId: course._id,
        })
      }
      else {
        result = await createSection({
          sectionName: data.sectionName,
          courseId: course._id,
        })
      }

      if (result) {
        dispatch(setCourse(result));
        setEditSectionName(null);
        setValue("sectionName", "")
      }
    } finally {
      loadingRef.current = false
      setLoading(false);
    }
  }


  const handleChangeEditSectionName = (sectionId, sectionName) => {
    if (editSectionName === sectionId) {
      cancelEdit();
      return;
    }
    setEditSectionName(sectionId);
    setValue("sectionName", sectionName);

  }

  return (
    <div className='text-richblack-5'>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-richblack-5">Course Builder</h2>
        <p className="mt-1 text-sm text-richblack-300">
          Organize your course into sections and lectures.
        </p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-richblack-25" htmlFor="sectionName">
            Section Name <sup className="text-pink-200">*</sup>
          </label>
          <input type="text"
            id="sectionName"
            name='sectionName'
            placeholder="Add Section Name"
            {...register("sectionName", { required: true })}
            aria-invalid={Boolean(errors.sectionName)}
            aria-describedby={errors.sectionName ? "sectionName-error" : undefined}
            className='form-style w-full'
          />
          {errors.sectionName && (
            <span id="sectionName-error" role="alert" className="text-xs text-pink-200">
              Section Name is required
            </span>
          )}
        </div>
        <div className='flex flex-wrap items-center gap-4'>
          <IconBtn
            type="Submit"
            disabled={loading}
            text={
              loading
                ? (editSectionName ? "Saving..." : "Creating...")
                : (editSectionName ? "Edit Section Name" : "Create Section")
            }
            outline={true}
            customClasses={"text-yellow-50"}>
            <CiCirclePlus className='text-yellow-100 text-2xl font-bold' />
          </IconBtn>
          {
            editSectionName && (
              <button
                type='button'
                onClick={cancelEdit}
                className="rounded-md px-3 py-2 text-sm font-medium text-richblack-300 underline underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-50"
              >
                Cancel Edit
              </button>
            )
          }
        </div>
      </form>

      {
        course.courseContent.length > 0 && (
          <NestedView handleChangeEditSectionName={handleChangeEditSectionName} />

        )
      }

      <div className='mt-10 flex justify-end gap-x-3'>
        <button
          type="button"
          onClick={goBack}
          className='flex min-h-11 cursor-pointer items-center rounded-md px-5 font-medium text-richblack-200 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-50'
        >Back</button>

        <IconBtn
          type="button"
          text="Next"
          onclick={goToNext}>
          <MdNavigateNext />
        </IconBtn>
      </div>

    </div>
  )
}

export default CourseBuilderForm