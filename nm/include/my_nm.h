/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** my_nm
*/

#pragma once

#include "my_flags.h"
#include <sys/stat.h>
#include <sys/mman.h>
#include <stdio.h>
#include <unistd.h>
#include <stdbool.h>
#include <elf.h>

int my_nm(char *filepath);

int open_file(char *filepath);
void *get_file_memory(int file);
struct stat get_file_stat(int file);

int process_elf_file(void *file_memory);
bool is_elf_file(void *file_memory);

int handle_elf_32(void *file_memory);
int handle_elf_64(void *file_memory);
