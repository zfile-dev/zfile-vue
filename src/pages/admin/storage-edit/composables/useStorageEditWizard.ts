import { computed, nextTick, ref, watch, type Ref } from 'vue'
import type { FormInstance } from 'element-plus'
import { STEPS } from '../constants/storageEditGroups'
import type { FieldShowMap, StorageEditStep, StorageItem, StorageSourceParam } from '../types'

export const useStorageEditWizard = (options: {
  storageEditForm: Ref<FormInstance | undefined>
  storageSourceParamList: Ref<StorageSourceParam[]>
  fieldShowMap: Ref<FieldShowMap>
  storageItem: Ref<StorageItem>
  isEditMode: Ref<boolean>
}) => {
  const { storageEditForm, storageSourceParamList, fieldShowMap, storageItem, isEditMode } = options

  const renderSteps = computed<StorageEditStep[]>(() => {
    return STEPS.map((step) => {
      const fields = storageSourceParamList.value
        .filter((param) => step.groupKeys.includes(param.group))
        .filter((param) => fieldShowMap.value[param.key] !== false)
        .slice()
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))

      return { ...step, fields }
    }).filter((step) => {
      if (step.hideWhenEmpty && step.fields.length === 0) {
        return false
      }
      return true
    })
  })

  const currentStepIndex = ref(0)
  const visitedStepKeys = ref<Set<string>>(new Set())

  const currentStep = computed(
    () => renderSteps.value[currentStepIndex.value] ?? renderSteps.value[0]
  )

  const isFirstStep = computed(() => currentStepIndex.value === 0)
  const isLastStep = computed(() => currentStepIndex.value === renderSteps.value.length - 1)

  const collectStepProps = (stepIndex: number): string[] => {
    const step = renderSteps.value[stepIndex]
    if (!step) return []

    const props: string[] = []

    const systemValidatedFields = ['name', 'key', 'type']
    for (const field of systemValidatedFields) {
      if (step.systemFields.includes(field)) {
        props.push(field)
      }
    }

    for (const field of step.fields) {
      if (!field.required) continue
      if (fieldShowMap.value[field.key] === false) continue
      props.push(`storageSourceAllParam.${field.key}`)
    }

    return props
  }

  const validateStep = async (stepIndex: number): Promise<boolean> => {
    const props = collectStepProps(stepIndex)
    if (props.length === 0) return true

    const form = storageEditForm.value
    if (!form) return true

    try {
      await form.validateField(props as any)
      return true
    } catch (invalidFields) {
      handleValidationFailure(invalidFields as Record<string, unknown>)
      return false
    }
  }

  const markVisited = (key: string) => {
    if (!visitedStepKeys.value.has(key)) {
      visitedStepKeys.value.add(key)
    }
  }

  const goNext = async () => {
    if (isLastStep.value) return
    const ok = await validateStep(currentStepIndex.value)
    if (!ok) {
      return
    }
    currentStepIndex.value += 1
    markVisited(currentStep.value.key)
  }

  const goPrev = () => {
    if (isFirstStep.value) return
    currentStepIndex.value -= 1
  }

  const goToStep = async (targetIndex: number) => {
    if (targetIndex === currentStepIndex.value) return
    if (targetIndex < 0 || targetIndex >= renderSteps.value.length) return

    const targetKey = renderSteps.value[targetIndex].key

    if (targetIndex < currentStepIndex.value) {
      currentStepIndex.value = targetIndex
      return
    }

    if (isEditMode.value && visitedStepKeys.value.has(targetKey)) {
      currentStepIndex.value = targetIndex
      return
    }

    for (let i = currentStepIndex.value; i < targetIndex; i += 1) {
      // ElForm 只注册当前步骤的字段，切步后须等渲染完成再校验。
      await nextTick()
      const ok = await validateStep(i)
      if (!ok) {
        currentStepIndex.value = i
        return
      }
      currentStepIndex.value = i + 1
      markVisited(renderSteps.value[i + 1].key)
    }
  }

  const findStepIndexByProp = (prop: string): number => {
    const fieldKey = prop.replace(/^storageSourceAllParam\./, '')
    return renderSteps.value.findIndex((step) => {
      if (step.systemFields.includes(fieldKey)) return true
      return step.fields.some((field) => field.key === fieldKey)
    })
  }

  const handleValidationFailure = (invalidFields: Record<string, any>) => {
    const firstProp = Object.keys(invalidFields || {})[0]
    if (!firstProp) return

    const stepIndex = findStepIndexByProp(firstProp)
    if (stepIndex >= 0) {
      currentStepIndex.value = stepIndex
      markVisited(renderSteps.value[stepIndex].key)
    }

    nextTick(() => {
      const form = storageEditForm.value
      if (!form) return

      form.scrollToField(firstProp)
      const fieldElement = form.getField(firstProp)?.$el
      if (!(fieldElement instanceof HTMLElement)) return

      fieldElement.classList.add('zf-storage-edit--error-flash')
      setTimeout(() => fieldElement.classList.remove('zf-storage-edit--error-flash'), 1500)
    })
  }

  watch(
    isEditMode,
    (val) => {
      if (val) {
        renderSteps.value.forEach((step) => markVisited(step.key))
      }
    },
    { immediate: true }
  )

  watch(renderSteps, (steps) => {
    if (currentStepIndex.value >= steps.length) {
      currentStepIndex.value = Math.max(0, steps.length - 1)
    }
    if (steps[currentStepIndex.value]) {
      markVisited(steps[currentStepIndex.value].key)
    }
  })

  watch(
    () => storageItem.value.type,
    (newType, oldType) => {
      if (!isEditMode.value && newType && newType !== oldType) {
        currentStepIndex.value = 0
        visitedStepKeys.value = new Set([renderSteps.value[0]?.key].filter(Boolean) as string[])
      }
    }
  )

  markVisited(renderSteps.value[0]?.key ?? 'basic')

  return {
    renderSteps,
    currentStep,
    currentStepIndex,
    isFirstStep,
    isLastStep,
    visitedStepKeys,
    goNext,
    goPrev,
    goToStep,
    handleValidationFailure,
    findStepIndexByProp,
  }
}
