<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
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

async function cancel(req: AdoptionRequest) {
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

      <el-table-column label="操作" width="170" align="right">
        <template #default="{ row }">
          <el-button
            v-if="row.status === 'pending' && isMine(row)"
            type="danger"
            text
            :loading="busyId === row.id"
            :disabled="busyId === row.id"
            @click="cancel(row)"
          >
            取消
          </el-button>
          <template v-else-if="row.status === 'pending'">
            <el-button
              type="success"
              text
              :loading="busyId === row.id"
              :disabled="busyId === row.id"
              @click="accept(row)"
            >
              同意
            </el-button>
            <el-button
              type="warning"
              text
              :loading="busyId === row.id"
              :disabled="busyId === row.id"
              @click="deny(row)"
            >
              拒绝
            </el-button>
          </template>
          <span v-else class="done">—</span>
        </template>
      </el-table-column>
    </el-table>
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
</style>
