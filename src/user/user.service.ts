import { ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) { }

  async create(createUserDto: CreateUserDto) {
    try {
      return await this.userRepository.save(createUserDto);
    } catch (err) {
      if (err.code === '23505') {
        throw new ConflictException(`User with email ${createUserDto.email} already exists`);
      }
      throw new InternalServerErrorException('Error creating user');
    }
  }

  async findAll() {
    try {
      return await this.userRepository.find();
    } catch (err) {
      throw new InternalServerErrorException('Error retrieving users');
    }
  }

  async findOne(id: number) {
    try {
      const user = await this.userRepository.findOne({ where: { id } });
      if (!user) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }
      return user;
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      throw new InternalServerErrorException('Error finding user');
    }
  }

  async findByEmail(email: string) {
    try {
      const user = await this.userRepository.findOne({ where: { email } });
      if (!user) {
        throw new NotFoundException(`User with email ${email} not found`);
      }
      return user;
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      throw new InternalServerErrorException('Error finding user');
    }
  }

  async search(filters: { name?: string, isActive?: boolean }): Promise<User[]> {
    try {
      const query = this.userRepository.createQueryBuilder('user');

      if (filters.name) {
        query.andWhere('user.firstName ILIKE :name OR user.lastName ILIKE :name', { name: `%${filters.name}%` });
      }

      if (filters.isActive !== undefined) {
        query.andWhere('user.isActive = :isActive', { isActive: filters.isActive });
      }

      return await query.getMany();
    } catch (err) {
      throw new InternalServerErrorException('Error searching users');
    }
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    try {
      const result = await this.userRepository.update(id, updateUserDto);
      if (result.affected === 0) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }
      return this.findOne(id);
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      if (err.code === '23505') {
        throw new ConflictException('Email already in use');
      }
      throw new InternalServerErrorException('Error updating user');
    }
  }

  async remove(id: number) {
    try {
      const result = await this.userRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }
      return { message: `User with ID ${id} successfully deleted` };
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      throw new InternalServerErrorException('Error deleting user');
    }
  }
}
