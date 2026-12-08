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
      <h1>用户协议</h1>
      <p class="meta">更新日期：{{ updatedAt }}</p>

      <h2>一、服务内容</h2>
      <p>
        Animavita（以下简称"本平台"）为宠物送养人与领养人提供信息发布、沟通与领养流程记录服务。
        本平台仅提供信息撮合，不参与任何宠物交易，不收取任何费用，也不对领养结果作出担保。
      </p>

      <h2>二、账号与身份</h2>
      <p>
        用户须使用真实有效的邮箱注册，并对账号下的所有行为负责。注册时选择的身份（送养人 / 领养人）
        用于决定可使用的功能，不得冒用他人身份。
      </p>

      <h2>三、发布内容规范</h2>
      <p>用户发布的内容（宠物信息、社区图文、评论）须遵守法律法规，不得包含以下内容：</p>
      <ul>
        <li>违法违规、色情低俗、暴力恐怖内容；</li>
        <li>广告引流、赌博、诈骗、办证等违法信息；</li>
        <li>侵犯他人隐私（他人联系方式、住址等）的内容；</li>
        <li>虚假领养信息、以领养为名的买卖行为。</li>
      </ul>
      <p>
        本平台对文本内容进行关键词过滤；用户可通过举报功能反馈违规内容，
        平台核实后将采取删除内容、限制功能等措施。
      </p>

      <h2>四、领养行为</h2>
      <p>
        送养人应如实描述宠物健康状况与性格；领养人应如实填写领养问卷，并在领养后按约定完成回访。
        多次未按约定完成回访将影响账号的领养信誉分。双方应自行核实对方信息，
        由此产生的纠纷由双方自行处理。
      </p>

      <h2>五、禁止活体交易</h2>
      <p>
        本平台禁止任何形式的活体买卖、有偿领养或以领养名义收取费用。
        如发现此类行为，平台将删除内容并封禁账号。
      </p>

      <h2>六、免责声明</h2>
      <p>
        宠物健康、性格与领养后的适应情况由送养人与领养人自行确认，本平台不承担由此产生的医疗、
        意外或法律责任。因不可抗力导致的服务中断，本平台不承担责任。
      </p>

      <h2>七、协议变更</h2>
      <p>本协议可能随功能调整而更新，更新后将在本页面公布，继续使用即视为同意变更后的协议。</p>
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
