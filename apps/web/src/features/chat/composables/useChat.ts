import { computed, toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query'
import {
  fetchConversations,
  fetchMessages,
  openConversation,
  sendMessage,
} from '../api/chat.api'
import { chatKeys } from '../api/chat.queries'
import type {
  Conversation,
  OpenConversationInput,
  SendMessageInput,
} from '../types/chat.types'

type ConversationQueryOptions = {
  enabled?: MaybeRefOrGetter<boolean>
  refetchInterval?: MaybeRefOrGetter<number | false>
  refetchOnWindowFocus?: boolean
}

type MessageQueryOptions = {
  refetchInterval?: MaybeRefOrGetter<number | false>
  refetchOnWindowFocus?: boolean
}

function clearConversationUnread(
  conversations: Conversation[] | undefined,
  conversationId: string,
): Conversation[] | undefined {
  if (!conversations) return conversations

  let changed = false
  const next = conversations.map((conversation) => {
    if (conversation.id !== conversationId || conversation.unreadCount === 0) {
      return conversation
    }

    changed = true
    return { ...conversation, unreadCount: 0 }
  })

  return changed ? next : conversations
}

export function useConversationsQuery(
  options: ConversationQueryOptions = {},
) {
  return useQuery(() => ({
    queryKey: chatKeys.conversations(),
    queryFn: fetchConversations,
    enabled: toValue(options.enabled) ?? true,
    refetchInterval: toValue(options.refetchInterval) ?? false,
    refetchOnWindowFocus: options.refetchOnWindowFocus ?? false,
  }))
}

export function useConversationUnreadCount(
  options: ConversationQueryOptions = {},
) {
  const query = useConversationsQuery(options)
  const unreadCount = computed(() =>
    (query.data.value ?? []).reduce(
      (total, conversation) => total + conversation.unreadCount,
      0,
    ),
  )

  return { ...query, unreadCount }
}

export function useMessagesQuery(
  conversationId: MaybeRefOrGetter<string>,
  options: MessageQueryOptions = {},
) {
  const queryClient = useQueryClient()

  return useQuery(() => {
    const id = toValue(conversationId)

    return {
      queryKey: chatKeys.messageList(id),
      queryFn: async () => {
        const feed = await fetchMessages(id)

        // The backend marks the conversation read when messages are listed.
        // Reflect that side effect immediately in the shared header/list cache.
        queryClient.setQueryData<Conversation[]>(
          chatKeys.conversations(),
          (conversations) => clearConversationUnread(conversations, id),
        )

        return feed
      },
      enabled: Boolean(id),
      refetchInterval: toValue(options.refetchInterval) ?? false,
      refetchOnWindowFocus: options.refetchOnWindowFocus ?? false,
    }
  })
}

export function useOpenConversationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: OpenConversationInput) => openConversation(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: chatKeys.conversations() }),
  })
}

export function useSendMessageMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: SendMessageInput) => sendMessage(input),
    onSuccess: (_data, { conversationId }) =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: chatKeys.messageList(conversationId),
        }),
        queryClient.invalidateQueries({ queryKey: chatKeys.conversations() }),
      ]),
  })
}
