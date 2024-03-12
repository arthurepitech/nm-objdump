/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Names that GNU binutils gives to file formats and architectures
*/

#include "my_objdump.h"

typedef struct machine_names_s {
    uint16_t machine;
    const char *format_64;
    const char *format_32;
    const char *architecture_64;
    const char *architecture_32;
} machine_names_t;

static const machine_names_t MACHINES[] = {
    {EM_X86_64, "elf64-x86-64", "elf32-x86-64", "i386:x86-64", "i386:x64-32"},
    {EM_386, "elf64-little", "elf32-i386", "i386", "i386"},
    {EM_AARCH64, "elf64-littleaarch64", "elf32-littleaarch64", "aarch64",
        "aarch64:ilp32"},
    {EM_ARM, "elf64-little", "elf32-littlearm", "arm", "arm"},
    {EM_RISCV, "elf64-littleriscv", "elf32-littleriscv", "riscv:rv64",
        "riscv:rv32"},
};

static const machine_names_t *find_machine(const elf_file_t *elf)
{
    size_t count = sizeof(MACHINES) / sizeof(MACHINES[0]);

    for (size_t i = 0; i < count; i++)
        if (MACHINES[i].machine == elf->header.machine)
            return &MACHINES[i];
    return NULL;
}

const char *format_name(const elf_file_t *elf)
{
    const machine_names_t *names = find_machine(elf);

    if (names == NULL)
        return elf->is_64 ? "elf64-little" : "elf32-little";
    return elf->is_64 ? names->format_64 : names->format_32;
}

const char *architecture_name(const elf_file_t *elf)
{
    const machine_names_t *names = find_machine(elf);

    if (names == NULL)
        return "UNKNOWN!";
    return elf->is_64 ? names->architecture_64 : names->architecture_32;
}
