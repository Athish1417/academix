import { createCrudHooks } from '@/modules/academics/crud';
import { sectionsService } from './sections.service';
import type {
  Section,
  CreateSectionRequest,
  UpdateSectionRequest,
  SectionListParams,
} from '@/types/api';

export const {
  keys: sectionKeys,
  useList: useSections,
  useOne: useSection,
  useCreate: useCreateSection,
  useUpdate: useUpdateSection,
  useDelete: useDeleteSection,
} = createCrudHooks<
  Section,
  CreateSectionRequest,
  UpdateSectionRequest,
  SectionListParams
>('sections', sectionsService);
