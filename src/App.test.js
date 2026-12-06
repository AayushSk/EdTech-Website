import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import App from './App';
import Navbar from './components/common/Navbar';
import ReviewSection from './components/core/HomePage/ReviewSection';
import InstructorDashboard from './components/core/Dashboard/InstructorDashboard';
import MostPopularCourses from './components/core/HomePage/MostPopularCourses';
import ConfirmationModal from './components/common/ConfirmationModal';
import Footer from './components/common/Footer';
import RequirementField from './components/core/Dashboard/Add Course/CourseInformation/RequirementField';
import rootReducer from './reducer';
import { toast } from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { apiConnector } from './services/apiconnector';
import {
  addCourseDetails,
  createSubSection,
  deleteCourse,
  deleteSection,
  fetchCourseDetails,
  getFullDetailsOfCourse,
  updateSection,
} from './services/courseDetailsAPI';

jest.mock('./services/apiconnector', () => ({
  apiConnector: jest.fn(),
}));

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
}));

jest.mock('./services/apis', () => ({
  endpoints: {
    REFRESH_SESSION_API: '/auth/refresh',
    LOGOUT_API: '/auth/logout',
    SENDOTP_API: '/auth/sendotp',
    SIGNUP_API: '/auth/signup',
    LOGIN_API: '/auth/login',
    RESETPASSTOKEN_API: '/auth/reset-password-token',
    RESETPASSWORD_API: '/auth/reset-password',
  },
  ratingsEndpoints: {
    REVIEWS_DETAILS_API: '/reviews',
  },
  courseEndpoints: {
    CREATE_COURSE_API: '/course/create',
    CREATE_SUBSECTION_API: '/course/subsection/create',
    GENERATE_VIDEO_UPLOAD_SIGNATURE_API: '/course/video-upload-signature',
    COURSE_DETAILS_API: '/course/details',
    GET_MOST_POPULAR_COURSES_API: '/course/popular',
    GET_FULL_COURSE_DETAILS_AUTHENTICATED: '/course/full-details',
    UPDATE_SECTION_API: '/section/update',
    DELETE_SECTION_API: (courseId, sectionId) =>
      `/course/${courseId}/sections/${sectionId}`,
    DELETE_SUBSECTION_API: (courseId, sectionId, subSectionId) =>
      `/course/${courseId}/sections/${sectionId}/subsections/${subSectionId}`,
    DELETE_COURSE_API: (courseId) => `/course/${courseId}`,
    UPDATE_SUBSECTION_API: '/subsection/update',
  },
  catalogData: {
    CATALOGPAGEDATA_API: '/category/details',
  },
  categories: {
    CATEGORIES_API: '/categories',
  },
  profileEndpoints: {
    GET_ALL_INSTRUCTOR_DASHBOARD_DETAILS_API: '/profile/instructor-dashboard',
  },
  studentEndpoints: {
    COURSE_PAYMENT_API: '/payment/capture',
    COURSE_VERIFY_API: '/payment/verify',
    SEND_PAYMENT_SUCCESS_EMAIL_API: '/payment/success-email',
  },
  settingsEndpoints: {
    UPDATE_DISPLAY_PICTURE_API: '/profile/picture',
    UPDATE_PROFILE_API: '/profile/update',
    CHANGE_PASSWORD_API: '/profile/password',
    DELETE_PROFILE_API: '/profile/delete',
  },
}));

jest.mock('react-hot-toast', () => ({
  toast: {
    loading: jest.fn(),
    success: jest.fn(),
    error: jest.fn(),
    dismiss: jest.fn(),
  },
}));

jest.mock(
  '@vercel/analytics/react',
  () => ({ Analytics: () => null }),
  { virtual: true }
);

test('hides the review section when there are no valid reviews', async () => {
  apiConnector.mockReset();
  apiConnector.mockResolvedValue({
    data: {
      success: true,
      data: [
        { rating: 0, review: '   ', user: { firstName: 'Jane', lastName: 'Doe' } },
        { rating: null, review: '', user: { firstName: 'John', lastName: 'Smith' } },
      ],
    },
  });

  render(<ReviewSection />);
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.queryByText(/Reviews from other learners/i)).not.toBeInTheDocument();
});

test('loads the next review page using the returned cursor', async () => {
  apiConnector.mockReset();
  apiConnector
    .mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          { rating: 5, review: 'First review', user: {}, course: {} },
        ],
        pagination: { hasNextPage: true, nextCursor: 'cursor-1', limit: 10 },
      },
    })
    .mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          { rating: 4, review: 'Second review', user: {}, course: {} },
        ],
        pagination: { hasNextPage: false, nextCursor: null, limit: 10 },
      },
    });

  render(<ReviewSection />);

  const loadMoreButton = await screen.findByRole('button', { name: /load more reviews/i });
  await act(async () => {
    fireEvent.click(loadMoreButton);
    await Promise.resolve();
  });

  await waitFor(() => {
    expect(screen.getByText('Second review')).toBeInTheDocument();
  });
  expect(apiConnector.mock.calls[0][4]).toEqual({ limit: 10 });
  expect(apiConnector.mock.calls[1][4]).toEqual({ limit: 10, cursor: 'cursor-1' });
});

test('authentication state has no bearer or localStorage JWT dependency', () => {
  const authSource = require('./slices/authSlice').default;
  const authInitialState = authSource(undefined, { type: '@@INIT' });

  expect(authInitialState).not.toHaveProperty('token');
  expect(authInitialState.isAuthenticated).toBe(false);
  expect(authInitialState.isSessionChecked).toBe(false);
});

test.each([
  ['updates', updateSection, 'PATCH'],
  ['deletes', deleteSection, 'DELETE'],
])('returns the updated course when a section %s', async (_action, sectionMutation, method) => {
  const updatedCourse = { _id: 'course-1', courseContent: [] };
  apiConnector.mockReset();
  apiConnector.mockResolvedValue({
    data: { success: true, updatedCourse },
  });

  await expect(
    sectionMutation({ courseId: 'course-1', sectionId: 'section-1' }, 'token')
  ).resolves.toEqual(
    updatedCourse
  );
  expect(apiConnector.mock.calls[0][0]).toBe(method);
  if (method === 'DELETE') {
    expect(apiConnector.mock.calls[0][1]).toBe('/course/course-1/sections/section-1');
  }
});

test('deletes a course with its ID in the URL rather than the request body', async () => {
  apiConnector.mockReset();
  apiConnector.mockResolvedValue({ data: { success: true } });

  await expect(deleteCourse('course-1')).resolves.toBe(true);

  expect(apiConnector.mock.calls[0]).toEqual(['DELETE', '/course/course-1']);
});

test.each([
  ['public course details', fetchCourseDetails, '/course/details'],
  ['enrolled course details', getFullDetailsOfCourse, '/course/full-details'],
])('fetches %s with GET and query parameters', async (_description, fetchDetails, endpoint) => {
  apiConnector.mockReset();
  apiConnector.mockResolvedValue({ data: { success: true, data: {} } });

  await fetchDetails('course-1');

  expect(apiConnector.mock.calls[0]).toEqual([
    'GET',
    endpoint,
    null,
    null,
    { courseId: 'course-1' },
  ]);
});

test('confirmation dialog only invokes the chosen action', () => {
  const confirmLogout = jest.fn();
  const cancelLogout = jest.fn();

  render(
    <ConfirmationModal
      modalData={{
        text1: 'Log out?',
        text2: 'Are you sure you want to log out?',
        btn1Text: 'Log out',
        btn2Text: 'Cancel',
        btn1Handler: confirmLogout,
        btn2Handler: cancelLogout,
      }}
    />
  );

  expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(cancelLogout).toHaveBeenCalledTimes(1);
  expect(confirmLogout).not.toHaveBeenCalled();
});

test('mobile navigation opens, expands catalog categories, and closes after navigation', async () => {
  apiConnector.mockReset().mockResolvedValue({
    data: { data: [{ _id: 'category-1', name: 'Web Development' }] },
  });
  const store = configureStore({ reducer: rootReducer });

  render(
    <Provider store={store}>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </Provider>
  );

  fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
  const mobileNavigation = screen.getByRole('navigation', { name: 'Mobile navigation' });
  expect(mobileNavigation).toBeInTheDocument();

  fireEvent.click(within(mobileNavigation).getByRole('button', { name: 'Catalog' }));
  expect(await within(mobileNavigation).findByRole('link', { name: 'Web Development' })).toHaveAttribute(
    'href',
    '/catalog/web-development'
  );

  fireEvent.click(within(mobileNavigation).getByRole('link', { name: 'Home' }));
  expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
});

test('footer links only to existing pages and uses placeholders for socials', () => {
  render(
    <MemoryRouter>
      <Footer />
    </MemoryRouter>
  );

  expect(screen.getByRole('link', { name: 'Course catalog' })).toHaveAttribute(
    'href',
    '/catalog'
  );
  expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute(
    'href',
    '/contact'
  );
  expect(screen.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
    'href',
    '#social-links'
  );
  expect(screen.queryByText('Careers')).not.toBeInTheDocument();
});

test('shows at most five courses returned by the popular-courses API', async () => {
  apiConnector.mockReset();
  apiConnector.mockResolvedValue({
    data: {
      success: true,
      data: Array.from({ length: 6 }, (_, index) => ({
        _id: `course-${index + 1}`,
        courseName: `Course ${index + 1}`,
        price: 500,
        popularityCount: 10 - index,
        ratingAndReviews: [],
      })),
    },
  });

  render(
    <MemoryRouter>
      <MostPopularCourses />
    </MemoryRouter>
  );

  expect(
    await screen.findByRole('heading', { name: 'Most Popular Courses' })
  ).toBeInTheDocument();
  expect(await screen.findAllByRole('link', { name: 'View course' })).toHaveLength(5);
  expect(screen.queryByText('Course 6')).not.toBeInTheDocument();
});

test('loads instructor dashboard stats from the instructor dashboard API', async () => {
  apiConnector.mockReset();
  apiConnector.mockResolvedValue({
    data: {
      success: true,
      data: [
        {
          _id: 'course-1',
          courseName: 'React Foundations',
          courseDescription: 'Build React applications.',
          totalStudents: 7,
          totalRevenue: 7000,
        },
      ],
    },
  });

  render(
    <MemoryRouter>
      <InstructorDashboard />
    </MemoryRouter>
  );

  expect(
    await screen.findByRole('heading', { name: 'Instructor Dashboard' })
  ).toBeInTheDocument();
  expect(await screen.findByText('React Foundations')).toBeInTheDocument();
  expect(screen.getByText('Total enrollments')).toBeInTheDocument();
  expect(apiConnector.mock.calls[0][0]).toBe('GET');
  expect(apiConnector.mock.calls[0][1]).toBe('/profile/instructor-dashboard');
});

test('direct instructor dashboard navigation survives session restoration', async () => {
  apiConnector.mockReset();
  apiConnector.mockImplementation((_method, endpoint) => {
    if (endpoint === '/auth/refresh') {
      return Promise.resolve({
        data: { success: true, user: { accountType: 'Instructor' } },
      });
    }

    return Promise.resolve({ data: { success: true, data: [] } });
  });

  const store = configureStore({ reducer: rootReducer });
  await act(async () => {
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/dashboard/instructor']}>
          <App />
        </MemoryRouter>
      </Provider>
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(screen.getByRole('heading', { name: 'Instructor Dashboard' })).toBeInTheDocument();
  expect(screen.getByText("You haven't created any courses yet.")).toBeInTheDocument();
  expect(screen.queryByText(/404 NOT FOUND/i)).not.toBeInTheDocument();
});

test('requirements field uses shared styling and adds/removes readable entries', async () => {
  const setValue = jest.fn();
  render(
    <RequirementField
      name="courseRequirements"
      label="Requirements/Instructions"
      register={jest.fn()}
      errors={{}}
      setValue={setValue}
    />
  );

  const input = screen.getByRole('textbox', {
    name: 'Requirements/Instructions *',
  });
  expect(input).toHaveClass('form-style');

  fireEvent.change(input, { target: { value: '  Laptop  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add requirement' }));

  expect(await screen.findByText('Laptop')).toBeInTheDocument();
  expect(setValue).toHaveBeenLastCalledWith(
    'courseRequirements',
    ['Laptop'],
    { shouldValidate: true }
  );

  fireEvent.click(screen.getByRole('button', { name: 'Remove requirement: Laptop' }));
  expect(screen.queryByText('Laptop')).not.toBeInTheDocument();
});

test('requirement validation appears only after submit and clears when a requirement is added', async () => {
  const RequirementForm = () => {
    const {
      register,
      setValue,
      handleSubmit,
      formState: { errors },
    } = useForm();

    return (
      <form onSubmit={handleSubmit(() => {})}>
        <RequirementField
          name="courseRequirements"
          label="Requirements/Instructions"
          register={register}
          errors={errors}
          setValue={setValue}
        />
        <button type="submit">Submit requirements</button>
      </form>
    );
  };

  render(<RequirementForm />);

  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Submit requirements' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Requirements/Instructions is required'
  );

  fireEvent.change(
    screen.getByRole('textbox', { name: 'Requirements/Instructions *' }),
    { target: { value: 'A computer' } }
  );
  fireEvent.click(screen.getByRole('button', { name: 'Add requirement' }));

  await waitFor(() => {
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

test('shows the server upload error when course creation fails', async () => {
  const serverMessage = 'Thumbnail upload failed. Verify Cloudinary permissions.';
  apiConnector.mockReset();
  apiConnector.mockRejectedValue({
    message: 'Request failed with status code 502',
    response: { data: { message: serverMessage } },
  });
  toast.error.mockClear();

  await expect(addCourseDetails(new FormData())).resolves.toBeNull();

  expect(toast.error).toHaveBeenCalledWith(serverMessage);
});

test('uploads lecture video to Cloudinary before saving subsection metadata', async () => {
  const uploadedUrl = 'https://res.cloudinary.com/demo/video/upload/lecture.mp4';
  const onUploadProgress = jest.fn();
  apiConnector.mockReset();
  apiConnector
    .mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          cloudName: 'demo',
          apiKey: 'public-api-key',
          timestamp: 123,
          folder: 'lectures',
          signature: 'signed-value',
        },
      },
    })
    .mockResolvedValueOnce({
      data: { success: true, data: { _id: 'course-1' } },
    });
  axios.post.mockReset().mockImplementation((_url, _formData, config) => {
    config.onUploadProgress({ loaded: 25, total: 100 });
    return Promise.resolve({ data: { secure_url: uploadedUrl } });
  });

  const videoFile = new File(['video'], 'lecture.mp4', { type: 'video/mp4' });
  await expect(
    createSubSection(
      {
        sectionId: 'section-1',
        title: 'Lecture',
        description: 'Introduction',
        courseId: 'course-1',
        videoFile,
      },
      onUploadProgress
    )
  ).resolves.toEqual({ _id: 'course-1' });

  expect(axios.post.mock.calls[0][0]).toBe(
    'https://api.cloudinary.com/v1_1/demo/video/upload'
  );
  expect(onUploadProgress.mock.calls).toEqual([[25], [null]]);
  expect(apiConnector.mock.calls[1]).toEqual([
    'POST',
    '/course/subsection/create',
    {
      sectionId: 'section-1',
      title: 'Lecture',
      description: 'Introduction',
      courseId: 'course-1',
      videoUrl: uploadedUrl,
    },
  ]);
});
