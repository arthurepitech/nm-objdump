/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** my_nm
*/

#pragma once

#include <sys/stat.h>
#include <sys/mman.h>
#include <stdio.h>
#include <unistd.h>
#include <stdbool.h>
#include <stdlib.h>
#include <elf.h>
#include <string.h>

typedef struct {
    Elf64_Sym *sym;
    char *strtab;
} SymbolInfo;

typedef struct SymTypTab_s {
    int stt;
    uint32_t sht;
    uint32_t flag;
    char type;
} SymTypTab_t;

typedef struct {
    void *file_memory;
    size_t file_size;
    bool is_64;
    Elf64_Ehdr *ehdr64;
    Elf32_Ehdr *ehdr32;
    Elf64_Shdr *shdr64;
    Elf32_Shdr *shdr32;
    char *strtab;
    char *filename;
} Elf_File;

int my_nm(char *filepath);

int open_file(char *filepath);
void *get_file_memory(int file);
struct stat get_file_stat(int file);

Elf_File *init_elf_file(void *mapped_memory, size_t file_size);
int process_elf_file(Elf_File *elf_file);
bool is_elf_file(void *file_memory);

int handle_elf_64(Elf_File *elf_file);
bool check_file_integrity_64(Elf_File *elf_file);
int symbol_prefix_rank(const char *name);
bool check_sym_name(char *name);
char get_symbol_type_64(Elf64_Sym *sym, Elf64_Shdr *shdr);
void print_symbols_64(Elf_File *elf_file, int num_symbols
    , Elf64_Sym *symtab, char *strtab);

int handle_elf_32(void *file_memory);
