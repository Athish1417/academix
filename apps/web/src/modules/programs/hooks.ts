import { createCrudHooks } from '@/modules/academics/crud';
import { programsService } from './programs.service';
import type {
  Program,
  CreateProgramRequest,
  UpdateProgramRequest,
  ProgramListParams,
} from '@/types/api';

export const {
  keys: programKeys,
  useList: usePrograms,
  useOne: useProgram,
  useCreate: useCreateProgram,
  useUpdate: useUpdateProgram,
  useDelete: useDeleteProgram,
} = createCrudHooks<
  Program,
  CreateProgramRequest,
  UpdateProgramRequest,
  ProgramListParams
>('programs', programsService);
