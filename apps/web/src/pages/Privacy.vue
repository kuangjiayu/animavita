<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'

const router = useRouter()

const updatedAt = '2026-12-08'
</script>

<template>
  <AppHeader />
  <div class="page">
    <el-button text class="back" @click="router.back()">‹ 返回</el-button>

    <article class="doc">
      <h1>隐私政策</h1>
      <p class="meta">更新日期：{{ updatedAt }}</p>

      <h2>一、我们收集哪些信息</h2>
      <ul>
        <li><strong>账号信息</strong>：邮箱、昵称、密码（服务端仅保存加密后的哈希，不保存明文）；</li>
        <li><strong>位置信息</strong>：注册时填写的经纬度，用于计算"附近的宠物"，不会公开展示精确坐标；</li>
        <li><strong>领养信息</strong>：申请时填写的问卷（住房情况、养宠经验、陪伴时长、家人意见）与回访记录；</li>
        <li><strong>内容信息</strong>：发布的宠物信息、社区图文、评论与聊天消息；</li>
        <li><strong>技术信息</strong>：会话令牌（用于保持登录）与访问日志。</li>
      </ul>

      <h2>二、信息如何使用</h2>
      <p>
        上述信息仅用于实现平台功能：展示宠物、匹配距离、记录领养流程、发送站内通知与保证账号安全。
        我们不会将你的信息出售或提供给第三方用于营销。
      </p>

      <h2>三、信息的可见范围</h2>
      <ul>
        <li>宠物信息与社区内容对登录用户可见；</li>
        <li>领养问卷仅对<strong>该宠物的送养人与申请人本人</strong>可见；</li>
        <li>聊天消息仅对会话的两个参与者可见；</li>
        <li>回访记录仅对领养人与送养人可见。</li>
      </ul>

      <h2>四、信息的存储与保护</h2>
      <p>
        密码使用 Argon2 哈希存储；登录令牌使用 JWT，访问令牌短期有效、刷新令牌可撤销；
        聊天与问卷等数据存放在受访问控制的数据库中。上传的图片仅允许图片格式，
        并通过文件头校验，避免恶意文件。
      </p>

      <h2>五、你的权利</h2>
      <ul>
        <li>可以随时修改或删除自己发布的内容；</li>
        <li>可以退出登录，服务端会同时撤销当前会话；</li>
        <li>如需删除账号与全部数据，可通过下方联系方式提出。</li>
      </ul>

      <h2>六、Cookie 与本地存储</h2>
      <p>
        我们使用浏览器本地存储保存登录令牌与用户名，用于保持登录状态；不使用第三方广告或统计 Cookie。
      </p>

      <h2>七、未成年人保护</h2>
      <p>未满 18 周岁的用户应在监护人陪同下使用本平台，并在领养前取得监护人同意。</p>

      <h2>八、联系方式</h2>
      <p>如对本政策有疑问或需要删除数据，可通过仓库 Issue 联系我们。</p>
    </article>
  </div>
</template>

<style scoped>
.page {
  max-width: 760px;
  margin: 0 auto;
  padding: 20px 24px 56px;
}
.back {
  color: var(--color-muted-foreground, #475569);
}
.doc {
  margin-top: 8px;
  padding: 24px 28px 32px;
  background: #fff;
  border: 1px solid var(--color-border, #fed7aa);
  border-radius: 14px;
  line-height: 1.9;
  color: var(--color-foreground, #7c2d12);
}
h1 {
  margin: 0 0 4px;
  font-size: 24px;
}
.meta {
  margin: 0 0 20px;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
h2 {
  margin: 22px 0 8px;
  font-size: 16px;
}
p,
li {
  font-size: 14px;
}
ul {
  padding-left: 20px;
  margin: 8px 0;
}
</style>
