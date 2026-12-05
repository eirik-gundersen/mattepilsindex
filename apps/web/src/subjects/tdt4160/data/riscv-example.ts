export const riscvExample = `# Summer tallene 1 til 5
li t0, 5
li a0, 0

sum:
    add a0, a0, t0
    addi t0, t0, -1
    bnez t0, sum

li a7, 1
ecall

li a7, 10
ecall
`
