import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query'
import { postKeys } from '../../community/api/post.queries'
import { adminKeys } from '../../admin/api/admin.queries'
import {
  createReport,
  fetchPendingReportCount,
  fetchReports,
  handleReport,
} from '../api/report.api'
import { reportKeys } from '../api/report.queries'
import type {
  CreateReportInput,
  HandleReportInput,
  HandleReportResult,
  PendingReportCount,
  Report,
} from '../types/report.types'

type CountQueryOptions = {
  enabled?: MaybeRefOrGetter<boolean>
  refetchInterval?: MaybeRefOrGetter<number | false>
  refetchOnWindowFocus?: boolean
}

type ReportsQueryOptions = {
  enabled?: MaybeRefOrGetter<boolean>
  refetchInterval?: MaybeRefOrGetter<number | false>
  refetchOnWindowFocus?: boolean
}

export function usePendingReportCountQuery(
  options: CountQueryOptions = {},
) {
  return useQuery(() => ({
    queryKey: reportKeys.pendingCount(),
    queryFn: fetchPendingReportCount,
    enabled: toValue(options.enabled) ?? true,
    refetchInterval: toValue(options.refetchInterval) ?? false,
    refetchOnWindowFocus: options.refetchOnWindowFocus ?? false,
  }))
}

export function useReportsQuery(options: ReportsQueryOptions = {}) {
  return useQuery(() => ({
    queryKey: reportKeys.list(),
    queryFn: fetchReports,
    enabled: toValue(options.enabled) ?? true,
    refetchInterval: toValue(options.refetchInterval) ?? false,
    refetchOnWindowFocus: options.refetchOnWindowFocus ?? false,
  }))
}

export function useCreateReportMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateReportInput) => createReport(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: reportKeys.all }),
  })
}

type HandleContext = {
  previousReports?: Report[]
  previousCount?: PendingReportCount
}

export function useHandleReportMutation() {
  const queryClient = useQueryClient()

  return useMutation<HandleReportResult, Error, HandleReportInput, HandleContext>({
    mutationFn: (input) => handleReport(input),
    onMutate: async ({ reportId, action }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: reportKeys.list() }),
        queryClient.cancelQueries({ queryKey: reportKeys.pendingCount() }),
      ])

      const previousReports = queryClient.getQueryData<Report[]>(
        reportKeys.list(),
      )
      const previousCount = queryClient.getQueryData<PendingReportCount>(
        reportKeys.pendingCount(),
      )
      const target = previousReports?.find((item) => item.id === reportId)

      if (previousReports) {
        queryClient.setQueryData(
          reportKeys.list(),
          previousReports.map((report) =>
            report.id === reportId && report.status === 'pending'
              ? {
                  ...report,
                  status: 'handled' as const,
                  handledAction: action,
                  handledAt: new Date().toISOString(),
                  targetExists: action === 'remove' ? false : report.targetExists,
                }
              : report,
          ),
        )
      }

      if (previousCount && target?.status === 'pending') {
        queryClient.setQueryData(reportKeys.pendingCount(), {
          count: Math.max(0, previousCount.count - 1),
        })
      }

      return { previousReports, previousCount }
    },
    onError: (_error, _variables, context) => {
      if (context?.previousReports) {
        queryClient.setQueryData(reportKeys.list(), context.previousReports)
      }
      if (context?.previousCount) {
        queryClient.setQueryData(
          reportKeys.pendingCount(),
          context.previousCount,
        )
      }
    },
    onSettled: async (_data, _error, { action }) => {
      const invalidations = [
        queryClient.invalidateQueries({ queryKey: reportKeys.all }),
      ]

      // Removing a post/comment also changes community counters and the
      // moderation posts tab. Dismissing a valid report changes reports only.
      if (action === 'remove') {
        invalidations.push(
          queryClient.invalidateQueries({ queryKey: postKeys.all }),
          queryClient.invalidateQueries({
            queryKey: adminKeys.postsRoot(),
          }),
        )
      }

      await Promise.all(invalidations)
    },
  })
}
