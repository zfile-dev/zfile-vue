import type { Component } from 'vue'

export interface AdminCheckCardOption<T extends string = string> {
  value: T
  title: string
  description?: string
  icon?: Component
  disabled?: boolean
}
