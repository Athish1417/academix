import { createCrudService } from '@/modules/academics/crud';
import type {
  Course,
  CreateCourseRequest,
  UpdateCourseRequest,
} from '@/types/api';

export const coursesService = createCrudService<
  Course,
  CreateCourseRequest,
  UpdateCourseRequest
>('/courses');
