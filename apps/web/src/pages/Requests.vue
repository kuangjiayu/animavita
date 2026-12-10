<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { useAuth } from "../stores/auth";
import { request } from "../api";
import AppHeader from "../components/AppHeader.vue";

type Status = "pending" | "accepted" | "denied" | "cancelled";

type AdoptionRequest = {
  id: string;
  status: Status;
  createdAt: string;
  pet: {
    id: string;
    name: string;
    breed: string;
    owner: { id: string; name: string };
  };
  adopter: { id: string; name: string };
};

const router = useRouter();
const auth = useAuth();

const list = ref<AdoptionRequest[]>([]);
const loading = ref(true);
const error = ref("");

// 后端按角色返回：adopter 拿到"我发起的"，owner 拿到"我收到的"
async function load() {
  loading.value = true;
  error.value = "";
  try {
    list.value = await request<AdoptionRequest[]>("/adoption-requests/my");
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

// 我是申请人吗？（用 adopter.id 和我的 userId 比，比问"我是什么角色"更直接）
function isMine(req: AdoptionRequest) {
  return req.adopter.id === auth.userId;
}

/**
 * 取消是不可逆的：按领域规则，一人一宠只能申请一次，而且申请过的宠物
 * 不会再出现在「附近的宠物」里，所以必须在提交前明确告知后果。
 */
async function cancel(req: AdoptionRequest) {
  try {
    await ElMessageBox.confirm(
      "取消后这条申请无法恢复：你不能再申请这只宠物，它也不会再出现在你的附近列表里。",
      "确认取消申请？",
      {
        confirmButtonText: "仍要取消",
        cancelButtonText: "再想想",
        type: "warning",
      },
    );
  } catch {
    return; // 用户点了「再想想」
  }

  await transition(req, "cancelled", "cancel", "已取消申请");
}

async function accept(req: AdoptionRequest) {
  await transition(req, "accepted", "accept", "已同意该申请");
}

async function deny(req: AdoptionRequest) {
  await transition(req, "denied", "deny", "已拒绝该申请");
}

const busyId = ref("");

/**
 * 乐观更新：先改 UI，再发请求；失败回滚。
 * - 好处：点击立刻有反馈，不用等网络往返
 * - 代价：必须记住旧状态，失败时还原，否则前端会"假装成功"
 */
async function transition(
  req: AdoptionRequest,
  next: Status,
  action: "cancel" | "accept" | "deny",
  successText: string,
) {
  if (busyId.value) return;

  const previous = req.status;
  busyId.value = req.id;
  req.status = next;

  try {
    await request(`/adoption-requests/${req.id}/${action}`, { method: "PATCH" });
    ElMessage.success(successText);
  } catch (e) {
    req.status = previous;
    ElMessage.error((e as Error).message);
  } finally {
    busyId.value = "";
  }
}

const statusMap: Record<
  Status,
  { label: string; type: "warning" | "success" | "danger" | "info" }
> = {
  pending: { label: "待处理", type: "warning" },
  accepted: { label: "已同意", type: "success" },
  denied: { label: "已拒绝", type: "danger" },
  cancelled: { label: "已取消", type: "info" },
};

/* ---------- 审批视图：送养人看申请人情况后再决定 ---------- */

type Questionnaire = {
  housing: string;
  hasExperience: boolean;
  dailyHours: number;
  familyAgreed: boolean;
  note: string;
};

type RequestDetail = {
  id: string;
  status: Status;
  denialReason: string | null;
  pet: { id: string; name: string; breed: string; photo: string };
  adopter: {
    id: string;
    name: string;
    reputation: {
      score: number;
      missedCount: number;
      completedCount: number;
      pendingCount: number;
    };
  };
  questionnaire: Questionnaire | null;
};

const detailOpen = ref(false);
const detail = ref<RequestDetail | null>(null);
const detailLoading = ref(false);
const openingChat = ref(false);

/** 当前抽屉是不是「我收到的申请」：只有宠物主人才有同意/拒绝权 */
const detailIsOwner = ref(false);
const detailIsMine = computed(
  () => detail.value?.adopter.id === auth.userId,
);

const housingLabels: Record<string, string> = {
  own: "自有住房",
  rent: "租房",
  family: "与家人同住",
};

async function openDetail(req: AdoptionRequest) {
  detailOpen.value = true;
  detailLoading.value = true;
  detail.value = null;
  detailIsOwner.value = req.pet.owner.id === auth.userId;

  try {
    detail.value = await request<RequestDetail>(`/adoption-requests/${req.id}`);
  } catch (e) {
    ElMessage.error((e as Error).message);
    detailOpen.value = false;
  } finally {
    detailLoading.value = false;
  }
}

/** 从审批抽屉直接和申请人聊 */
async function chatWithAdopter() {
  if (!detail.value || openingChat.value) return;

  openingChat.value = true;
  try {
    const { id } = await request<{ id: string }>("/chat/conversations", {
      method: "POST",
      // 主人发起会话时必须指明和哪位申请人聊
      body: JSON.stringify({
        petId: detail.value.pet.id,
        adopterId: detail.value.adopter.id,
      }),
    });
    router.push(`/chat/${id}`);
  } catch (e) {
    ElMessage.error((e as Error).message);
  } finally {
    openingChat.value = false;
  }
}

/** 抽屉里同意/拒绝后同步列表与抽屉状态 */
async function decide(action: "accept" | "deny") {
  if (!detail.value || !detailIsOwner.value) return;

  const target = list.value.find((item) => item.id === detail.value?.id);
  if (!target) return;

  const next: Status = action === "accept" ? "accepted" : "denied";
  await transition(
    target,
    next,
    action,
    action === "accept" ? "已同意该申请" : "已拒绝该申请",
  );
  detail.value = { ...detail.value, status: target.status };

  if (action === "accept") detailOpen.value = false;
}

/** 申请人从抽屉里取消自己的申请（和列表里的取消是同一个确认流程） */
async function cancelDetail() {
  if (!detail.value || !detailIsMine.value) return;

  const target = list.value.find((item) => item.id === detail.value?.id);
  if (!target) return;

  await cancel(target);
  detail.value = { ...detail.value, status: target.status };

  if (target.status === "cancelled") detailOpen.value = false;
}

onMounted(load);
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">我的申请</h2>
        <p class="sub">申请人看到自己发起的；宠物主人看到收到的</p>
      </div>
      <el-button text :loading="loading" @click="load">↻ 刷新</el-button>
    </div>

    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      :closable="false"
      class="mt"
    />

    <el-skeleton v-else-if="loading" :rows="5" animated class="mt" />

    <el-empty
      v-else-if="list.length === 0"
      description="还没有申请"
      class="mt"
    />

    <el-table v-else :data="list" class="mt" stripe>
      <el-table-column label="宠物" min-width="160">
        <template #default="{ row }">
          <el-button
            text
            type="primary"
            @click="router.push(`/pets/${row.pet.id}`)"
          >
            {{ row.pet.name }}
          </el-button>
          <span class="breed">{{ row.pet.breed }}</span>
        </template>
      </el-table-column>

      <el-table-column label="申请人 / 主人" min-width="140">
        <template #default="{ row }">
          {{ isMine(row) ? row.pet.owner.name : row.adopter.name }}
        </template>
      </el-table-column>

      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-tag
            :type="statusMap[row.status as Status].type"
            effect="light"
            round
          >
            {{ statusMap[row.status as Status].label }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="提交时间" width="180">
        <template #default="{ row }">
          {{ new Date(row.createdAt).toLocaleString() }}
        </template>
      </el-table-column>

      <el-table-column label="操作" width="200" align="right">
        <template #default="{ row }">
          <!-- 统一文字按钮、强制不换行，避免三个按钮挤成两行 -->
          <div class="ops">
            <el-button text type="primary" size="small" @click="openDetail(row)">
              查看
            </el-button>

            <template v-if="row.status === 'pending'">
              <el-button
                v-if="isMine(row)"
                text
                type="danger"
                size="small"
                :loading="busyId === row.id"
                :disabled="busyId === row.id"
                @click="cancel(row)"
              >
                取消
              </el-button>
              <template v-else>
                <el-button
                  text
                  type="success"
                  size="small"
                  :loading="busyId === row.id"
                  :disabled="busyId === row.id"
                  @click="accept(row)"
                >
                  同意
                </el-button>
                <el-button
                  text
                  type="warning"
                  size="small"
                  :loading="busyId === row.id"
                  :disabled="busyId === row.id"
                  @click="deny(row)"
                >
                  拒绝
                </el-button>
              </template>
            </template>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <!-- 审批抽屉：先看申请人情况，再决定同意或拒绝 -->
    <el-drawer v-model="detailOpen" title="领养申请详情" size="420px">
      <el-skeleton v-if="detailLoading" :rows="6" animated />

      <div v-else-if="detail" class="detail">
        <div class="pet-row">
          <el-image v-if="detail.pet.photo" :src="detail.pet.photo" fit="cover" class="pet-cover" />
          <div class="pet-info">
            <strong>{{ detail.pet.name }}</strong>
            <span class="muted">{{ detail.pet.breed }}</span>
          </div>
          <el-tag :type="statusMap[detail.status].type" effect="light" round>
            {{ statusMap[detail.status].label }}
          </el-tag>
        </div>

        <el-divider />

        <p class="section-title">申请人</p>
        <div class="adopter-row">
          <span class="avatar">{{ (detail.adopter.name || "匿")[0] }}</span>
          <span class="adopter-name">{{ detail.adopter.name || "匿名" }}</span>
          <el-button
            v-if="detailIsOwner"
            text
            type="primary"
            size="small"
            :loading="openingChat"
            @click="chatWithAdopter"
          >
            立即沟通
          </el-button>
        </div>

        <!-- 领养信誉分：错过回访会扣分，送养人据此判断申请人是否靠谱 -->
        <div class="reputation">
          <div class="rep-score">
            <span class="rep-num" :class="{ low: detail.adopter.reputation.score < 60 }">
              {{ detail.adopter.reputation.score }}
            </span>
            <span class="rep-label">领养信誉分</span>
          </div>
          <div class="rep-detail">
            <span>已完成回访 {{ detail.adopter.reputation.completedCount }} 次</span>
            <span :class="{ warn: detail.adopter.reputation.missedCount > 0 }">
              错过 {{ detail.adopter.reputation.missedCount }} 次
            </span>
          </div>
        </div>

        <p class="section-title">领养问卷</p>
        <template v-if="detail.questionnaire">
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="住房情况">
              {{ housingLabels[detail.questionnaire.housing] || detail.questionnaire.housing }}
            </el-descriptions-item>
            <el-descriptions-item label="养宠经验">
              {{ detail.questionnaire.hasExperience ? "养过" : "没养过" }}
            </el-descriptions-item>
            <el-descriptions-item label="每天陪伴">
              {{ detail.questionnaire.dailyHours }} 小时
            </el-descriptions-item>
            <el-descriptions-item label="家人同意">
              {{ detail.questionnaire.familyAgreed ? "已同意" : "未沟通" }}
            </el-descriptions-item>
            <el-descriptions-item v-if="detail.questionnaire.note" label="补充说明">
              {{ detail.questionnaire.note }}
            </el-descriptions-item>
          </el-descriptions>
        </template>
        <p v-else class="muted">这位申请人还没有填写问卷</p>

        <div v-if="detail.status === 'pending'" class="drawer-actions">
          <!-- 只有宠物主人能同意/拒绝；申请人只能取消自己的申请 -->
          <template v-if="detailIsOwner">
            <el-button type="warning" @click="decide('deny')">拒绝</el-button>
            <el-button type="primary" @click="decide('accept')">同意领养</el-button>
          </template>
          <el-button
            v-else-if="detailIsMine"
            type="danger"
            plain
            @click="cancelDetail"
          >
            取消申请
          </el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.page {
  max-width: 1040px;
  margin: 0 auto;
  padding: 28px 24px 48px;
}
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.title {
  margin: 0;
  font-size: 24px;
  color: var(--color-foreground, #9a3412);
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.mt {
  margin-top: 20px;
}
.breed {
  margin-left: 6px;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.done {
  color: var(--color-muted, #c0c4cc);
}
.detail {
  padding: 0 4px;
}
.pet-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.pet-cover {
  width: 56px;
  height: 56px;
  border-radius: 10px;
  flex: none;
  background: #f6efe7;
}
.pet-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.section-title {
  margin: 18px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-foreground, #7c2d12);
}
.adopter-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #fdba74;
  color: #7c2d12;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
}
.adopter-name {
  flex: 1;
  font-size: 14px;
}
.muted {
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.drawer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
}
.reputation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #fffdf8;
  border: 1px solid var(--color-border, #fed7aa);
}
.rep-score {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.rep-num {
  font-size: 22px;
  font-weight: 700;
  color: #16a34a;
}
.rep-num.low {
  color: #dc2626;
}
.rep-label {
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.rep-detail {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.rep-detail .warn {
  color: #dc2626;
}
.ops {
  display: flex;
  align-items: center;
  /* 左对齐：查看永远在同一个位置，同意/拒绝跟在它右边 */
  justify-content: flex-start;
  gap: 2px;
  white-space: nowrap;
}
/* 固定宽度的操作列 + 查看占固定宽度，保证对齐 */
.ops :deep(.el-button:first-child) {
  width: 44px;
  justify-content: flex-start;
}
/* Element 默认给相邻按钮加 12px 左外边距，这里统一去掉，靠 gap 控制间距 */
.ops :deep(.el-button) {
  margin-left: 0;
  padding: 4px 6px;
}
</style>
