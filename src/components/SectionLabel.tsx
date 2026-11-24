import type { ReactNode } from 'react'
import { Flex, Text } from '@radix-ui/themes'

// one repeated motif: a short accent rule before a quiet section name
export default function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Flex align="center" gap="2">
      <div className="rule-sm" aria-hidden="true" />
      <Text size="2" color="gray" weight="medium">
        {children}
      </Text>
    </Flex>
  )
}
