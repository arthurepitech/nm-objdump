/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** get_file_memory
*/

#include <sys/mman.h>
#include <sys/stat.h>
#include <stdio.h>

void *get_file_memory(int file)
{
    struct stat s;
    void *file_memory = NULL;

    if (fstat(file, &s) < 0) {
        perror("fstat");
        return NULL;
    }
    file_memory = mmap(NULL, s.st_size, PROT_READ, MAP_PRIVATE, file, 0);
    if (file_memory == MAP_FAILED) {
        perror("mmap");
        return NULL;
    }
    return file_memory;
}
