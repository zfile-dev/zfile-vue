export const useCodeCountdown = (defaultSeconds = 60) => {
  const countdown = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined

  const stopCountdown = () => {
    if (timer) clearInterval(timer)
    timer = undefined
  }

  const startCountdown = (seconds = defaultSeconds) => {
    stopCountdown()
    countdown.value = seconds
    timer = setInterval(() => {
      countdown.value -= 1
      if (countdown.value <= 0) stopCountdown()
    }, 1000)
  }

  onBeforeUnmount(stopCountdown)

  return { countdown, startCountdown, stopCountdown }
}
