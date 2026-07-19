import { createCrudHooks } from '@/modules/academics/crud';
import { publishersService } from './publishers.service';
import type {
  Publisher,
  CreatePublisherRequest,
  UpdatePublisherRequest,
  PublisherListParams,
} from '@/types/api';

export const {
  keys: publisherKeys,
  useList: usePublishers,
  useOne: usePublisher,
  useCreate: useCreatePublisher,
  useUpdate: useUpdatePublisher,
  useDelete: useDeletePublisher,
} = createCrudHooks<
  Publisher,
  CreatePublisherRequest,
  UpdatePublisherRequest,
  PublisherListParams
>('publishers', publishersService);
