import { createCrudHooks } from '@/modules/academics/crud';
import { coursesService } from './courses.service';
import type {
  Course,
  CreateCourseRequest,
  UpdateCourseRequest,
  CourseListParams,
} from '@/types/api';

export const {
  keys: courseKeys,
  useList: useCourses,
  useOne: useCourse,
  useCreate: useCreateCourse,
  useUpdate: useUpdateCourse,
  useDelete: useDeleteCourse,
} = createCrudHooks<
  Course,
  CreateCourseRequest,
  UpdateCourseRequest,
  CourseListParams
>('courses', coursesService);
