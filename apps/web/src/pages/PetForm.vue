<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { request } from '../api'
import AppHeader from '../components/AppHeader.vue'

const router = useRouter()
const formRef = ref<FormInstance>()
const loading = ref(false)

const name = ref('')
const breed = ref('')
const type = ref<'dog' | 'cat' | 'other'>('dog')
const gender = ref<'male' | 'female'>('male')
const maturity = ref<'puppy' | 'young' | 'adult' | 'senior'>('young')
const size = ref<'small' | 'medium' | 'big'>('medium')
const observations = ref('')
const photo = ref('')

/** el-form 校验需要一个 model 对象，这里用 getter 组合出当前值 */
const model = {
  get name() {
    return name.value
  },
  get breed() {
    return breed.value
  },
  get type() {
    return type.value
  },
  get gender() {
    return gender.value
  },
  get maturity() {
    return maturity.value
  },
  get size() {
    return size.value
  },
  get photo() {
    return photo.value
  },
}

const rules: FormRules = {
  name: [{ required: true, message: '请输入宠物名字', trigger: 'blur' }],
  breed: [{ required: true, message: '请输入品种', trigger: 'blur' }],
  type: [{ required: true, message: '请选择物种', trigger: 'change' }],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  maturity: [{ required: true, message: '请选择年龄段', trigger: 'change' }],
  size: [{ required: true, message: '请选择体型', trigger: 'change' }],
  photo: [{ type: 'url', message: '需要是一个合法 URL', trigger: 'blur' }],
}

async function submit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await request('/pets', {
      method: 'POST',
      body: JSON.stringify({
        name: name.value,
        breed: breed.value,
        type: type.value,
        gender: gender.value,
        maturity: maturity.value,
        size: size.value,
        observations: observations.value,
        // 图片上传走 S3 预签名，本地环境没有，先直接填 URL
        photos: photo.value ? [photo.value] : [],
      }),
    })

    ElMessage.success('发布成功')
    router.push('/pets')
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push('/pets')
}
</script>

<template>
  <AppHeader />
  <div class="page">
    <el-button text class="back" @click="goBack">‹ 返回列表</el-button>

    <el-card class="form-card">
      <h2 class="title">发布宠物</h2>

      <el-form ref="formRef" :model="model" :rules="rules" label-position="top">
        <el-row :gutter="16">
          <el-col :xs="24" :sm="12">
            <el-form-item label="名字" prop="name">
              <el-input v-model="name" placeholder="例如 Luna" />
            </el-form-item>
          </el-col>

          <el-col :xs="24" :sm="12">
            <el-form-item label="品种" prop="breed">
              <el-input v-model="breed" placeholder="例如 Border Collie" />
            </el-form-item>
          </el-col>

          <el-col :xs="24" :sm="12">
            <el-form-item label="物种" prop="type">
              <el-select v-model="type" class="full">
                <el-option label="狗" value="dog" />
                <el-option label="猫" value="cat" />
                <el-option label="其他" value="other" />
              </el-select>
            </el-form-item>
          </el-col>

          <el-col :xs="24" :sm="12">
            <el-form-item label="性别" prop="gender">
              <el-select v-model="gender" class="full">
                <el-option label="公" value="male" />
                <el-option label="母" value="female" />
              </el-select>
            </el-form-item>
          </el-col>

          <el-col :xs="24" :sm="12">
            <el-form-item label="年龄段" prop="maturity">
              <el-select v-model="maturity" class="full">
                <el-option label="幼年" value="puppy" />
                <el-option label="青年" value="young" />
                <el-option label="成年" value="adult" />
                <el-option label="老年" value="senior" />
              </el-select>
            </el-form-item>
          </el-col>

          <el-col :xs="24" :sm="12">
            <el-form-item label="体型" prop="size">
              <el-select v-model="size" class="full">
                <el-option label="小型" value="small" />
                <el-option label="中型" value="medium" />
                <el-option label="大型" value="big" />
              </el-select>
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <el-form-item label="照片 URL" prop="photo">
              <el-input v-model="photo" placeholder="https://..." />
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <el-form-item label="备注">
              <el-input v-model="observations" type="textarea" :rows="3" placeholder="性格、健康状况等" />
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <div class="actions">
              <el-button type="primary" :loading="loading" @click="submit">发布</el-button>
              <el-button @click="goBack">取消</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.page {
  max-width: 780px;
  margin: 0 auto;
  padding: 20px 24px 48px;
}
.back {
  color: var(--color-muted-foreground, #475569);
}
.form-card {
  margin-top: 8px;
}
.title {
  margin: 0 0 16px;
  font-size: 22px;
}
.full {
  width: 100%;
}
.actions {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}
</style>
